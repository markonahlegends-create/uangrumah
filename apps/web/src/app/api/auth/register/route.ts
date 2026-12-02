import { NextResponse } from "next/server";
import {
  createSession,
  createUserId,
  hashPassword,
  normalizeEmail,
} from "@/server/auth";
import { createId, getDatabase, nowIso } from "@/server/db";
import { seedHousehold } from "@/server/sync";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const email = normalizeEmail(String(body?.email ?? ""));
  const password = String(body?.password ?? "");
  const householdName = String(body?.householdName ?? "Rumah Tangga Saya").trim();
  const inviteCode = String(body?.inviteCode ?? "").trim().toUpperCase();

  if (name.length < 2 || name.length > 80) {
    return NextResponse.json({ error: "Nama harus terdiri dari 2–80 karakter." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Alamat email tidak valid." }, { status: 400 });
  }
  if (password.length < 8 || password.length > 200) {
    return NextResponse.json({ error: "Password minimal 8 karakter." }, { status: 400 });
  }
  if (householdName.length < 2 || householdName.length > 80) {
    return NextResponse.json({ error: "Nama rumah tangga harus terdiri dari 2–80 karakter." }, { status: 400 });
  }

  const database = getDatabase();
  const existingUser = database
    .prepare("SELECT id FROM users WHERE email = ?")
    .get(email);
  if (existingUser) {
    return NextResponse.json({ error: "Email sudah terdaftar." }, { status: 409 });
  }

  const userId = createUserId();
  const passwordHash = await hashPassword(password);
  let householdId = "";
  let role: "owner" | "admin" | "member" | "viewer" = "owner";
  let isNewHousehold = false;

  try {
    const register = database.transaction(() => {
      const userCount = (database.prepare("SELECT COUNT(*) AS count FROM users").get() as { count: number }).count;
      const timestamp = nowIso();

      if (userCount === 0) {
        householdId = createId();
        role = "owner";
        isNewHousehold = true;
        database
          .prepare("INSERT INTO households (id, name, created_at) VALUES (?, ?, ?)")
          .run(householdId, householdName, timestamp);
      } else {
        if (!inviteCode) throw new Error("INVITE_REQUIRED");
        const invite = database
          .prepare(
            `SELECT code, household_id AS householdId, role
             FROM invites
             WHERE code = ? AND used_at IS NULL AND expires_at > ?`,
          )
          .get(inviteCode, timestamp) as
          | { code: string; householdId: string; role: typeof role }
          | undefined;
        if (!invite) throw new Error("INVITE_INVALID");
        householdId = invite.householdId;
        role = invite.role;
      }

      database
        .prepare(
          "INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
        )
        .run(userId, email, name, passwordHash, timestamp);
      database
        .prepare(
          `INSERT INTO household_members
            (household_id, user_id, role, created_at)
           VALUES (?, ?, ?, ?)`,
        )
        .run(householdId, userId, role, timestamp);

      if (isNewHousehold) {
        seedHousehold(householdId);
      } else {
        database
          .prepare(
            "UPDATE invites SET used_by = ?, used_at = ? WHERE code = ?",
          )
          .run(userId, timestamp, inviteCode);
      }
    });

    register.immediate();
  } catch (error) {
    const message = error instanceof Error ? error.message : "UNKNOWN";
    if (message === "INVITE_REQUIRED") {
      return NextResponse.json(
        { error: "Server sudah memiliki rumah tangga. Masukkan kode undangan dari pemilik." },
        { status: 403 },
      );
    }
    if (message === "INVITE_INVALID") {
      return NextResponse.json(
        { error: "Kode undangan tidak valid, sudah dipakai, atau kedaluwarsa." },
        { status: 403 },
      );
    }
    return NextResponse.json(
      { error: "Pendaftaran gagal diproses." },
      { status: 500 },
    );
  }

  await createSession(userId);

  return NextResponse.json(
    {
      user: {
        id: userId,
        email,
        name,
        householdId,
        role,
        isNewHousehold,
      },
    },
    { status: 201 },
  );
}