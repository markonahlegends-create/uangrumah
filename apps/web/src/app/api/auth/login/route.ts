import { NextResponse } from "next/server";
import {
  createSession,
  normalizeEmail,
  verifyPassword,
} from "@/server/auth";
import { getDatabase } from "@/server/db";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = normalizeEmail(String(body?.email ?? ""));
  const password = String(body?.password ?? "");

  if (!email || !password) {
    return NextResponse.json(
      { error: "Email dan password wajib diisi." },
      { status: 400 },
    );
  }

  const user = getDatabase()
    .prepare(
      `SELECT users.id, users.email, users.name, users.password_hash AS passwordHash,
        household_members.household_id AS householdId,
        households.name AS householdName,
        household_members.role
       FROM users
       JOIN household_members ON household_members.user_id = users.id
       JOIN households ON households.id = household_members.household_id
       WHERE users.email = ?
       ORDER BY household_members.created_at
       LIMIT 1`,
    )
    .get(email) as
    | {
        id: string;
        email: string;
        name: string;
        passwordHash: string;
        householdId: string;
        householdName: string;
        role: string;
      }
    | undefined;

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return NextResponse.json(
      { error: "Email atau password tidak cocok." },
      { status: 401 },
    );
  }

  getDatabase()
    .prepare("DELETE FROM sessions WHERE expires_at <= ?")
    .run(new Date().toISOString());
  await createSession(user.id);

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      householdId: user.householdId,
      householdName: user.householdName,
      role: user.role,
    },
  });
}