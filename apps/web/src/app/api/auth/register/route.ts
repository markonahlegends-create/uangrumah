import { NextResponse } from "next/server";
import {
  createSession,
  createUserId,
  hashPassword,
  normalizeEmail,
} from "@/server/auth";
import { createId, nowIso, query, withTransaction } from "@/server/db";
import { seedHousehold } from "@/server/sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type InviteRow = {
  code: string;
  householdId: string;
  role: "admin" | "member" | "viewer";
};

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

  const existingUser = await query(
    "SELECT id FROM uangrumah.users WHERE LOWER(email) = LOWER($1)",
    [email],
  );
  if (existingUser.rowCount) {
    return NextResponse.json({ error: "Email sudah terdaftar." }, { status: 409 });
  }

  const userId = createUserId();
  const passwordHash = await hashPassword(password);
  let householdId = "";
  let role: "owner" | "admin" | "member" | "viewer" = "owner";
  let isNewHousehold = false;

  try {
    await withTransaction(async (client) => {
      await client.query("SELECT pg_advisory_xact_lock(94712003)");
      const userCountResult = await client.query<{ count: string }>(
        "SELECT COUNT(*)::text AS count FROM uangrumah.users",
      );
      const timestamp = nowIso();

      if (Number(userCountResult.rows[0]?.count ?? 0) === 0) {
        householdId = createId();
        role = "owner";
        isNewHousehold = true;
        await client.query(
          "INSERT INTO uangrumah.households (id, name, created_at) VALUES ($1, $2, $3)",
          [householdId, householdName, timestamp],
        );
      } else {
        if (!inviteCode) throw new Error("INVITE_REQUIRED");
        const inviteResult = await client.query<InviteRow>(
          `SELECT code, household_id AS "householdId", role
           FROM uangrumah.invites
           WHERE code = $1 AND used_at IS NULL AND expires_at > $2
           FOR UPDATE`,
          [inviteCode, timestamp],
        );
        const invite = inviteResult.rows[0];
        if (!invite) throw new Error("INVITE_INVALID");
        householdId = invite.householdId;
        role = invite.role;
      }

      await client.query(
        `INSERT INTO uangrumah.users
          (id, email, name, password_hash, created_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [userId, email, name, passwordHash, timestamp],
      );
      await client.query(
        `INSERT INTO uangrumah.household_members
          (household_id, user_id, role, created_at)
         VALUES ($1, $2, $3, $4)`,
        [householdId, userId, role, timestamp],
      );

      if (isNewHousehold) {
        await seedHousehold(client, householdId);
      } else {
        await client.query(
          "UPDATE uangrumah.invites SET used_by = $1, used_at = $2 WHERE code = $3",
          [userId, timestamp, inviteCode],
        );
      }
    });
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
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "23505"
    ) {
      return NextResponse.json({ error: "Email sudah terdaftar." }, { status: 409 });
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
