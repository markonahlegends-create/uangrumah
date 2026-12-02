import { NextResponse } from "next/server";
import {
  createSession,
  normalizeEmail,
  verifyPassword,
} from "@/server/auth";
import { nowIso, query } from "@/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type LoginRow = {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  householdId: string;
  householdName: string;
  role: "owner" | "admin" | "member" | "viewer";
};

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

  const result = await query<LoginRow>(
    `SELECT users.id, users.email, users.name,
      users.password_hash AS "passwordHash",
      household_members.household_id AS "householdId",
      households.name AS "householdName",
      household_members.role
     FROM uangrumah.users AS users
     JOIN uangrumah.household_members
       ON household_members.user_id = users.id
     JOIN uangrumah.households
       ON households.id = household_members.household_id
     WHERE LOWER(users.email) = LOWER($1)
     ORDER BY household_members.created_at
     LIMIT 1`,
    [email],
  );
  const user = result.rows[0];

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return NextResponse.json(
      { error: "Email atau password tidak cocok." },
      { status: 401 },
    );
  }

  await query("DELETE FROM uangrumah.sessions WHERE expires_at <= $1", [
    nowIso(),
  ]);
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