import { NextResponse } from "next/server";
import {
  createSession,
  createUserId,
  hashPassword,
  normalizeEmail,
} from "@/server/auth";
import { createId, nowIso, withTransaction } from "@/server/db";
import { seedHousehold } from "@/server/sync";
import { isSetupComplete } from "@/server/setup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (await isSetupComplete()) {
    return NextResponse.json(
      { error: "Server sudah disiapkan. Silakan masuk." },
      { status: 409 },
    );
  }

  const body = await request.json().catch(() => null);
  const householdName = String(body?.householdName ?? "").trim();
  const name = String(body?.name ?? "").trim();
  const email = normalizeEmail(String(body?.email ?? ""));
  const password = String(body?.password ?? "");

  if (householdName.length < 2 || householdName.length > 80) {
    return NextResponse.json(
      { error: "Nama rumah tangga harus terdiri dari 2–80 karakter." },
      { status: 400 },
    );
  }
  if (name.length < 2 || name.length > 80) {
    return NextResponse.json(
      { error: "Nama pemilik harus terdiri dari 2–80 karakter." },
      { status: 400 },
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Alamat email tidak valid." }, { status: 400 });
  }
  if (password.length < 8 || password.length > 200) {
    return NextResponse.json(
      { error: "Password minimal 8 karakter." },
      { status: 400 },
    );
  }

  const userId = createUserId();
  const householdId = createId();
  const timestamp = nowIso();
  const passwordHash = await hashPassword(password);

  try {
    await withTransaction(async (client) => {
      await client.query("SELECT pg_advisory_xact_lock(94712002)");
      const userCount = await client.query<{ count: string }>(
        "SELECT COUNT(*)::text AS count FROM uangrumah.users",
      );
      if (Number(userCount.rows[0]?.count ?? 0) > 0) {
        throw new Error("SETUP_COMPLETE");
      }

      await client.query(
        "INSERT INTO uangrumah.households (id, name, created_at) VALUES ($1, $2, $3)",
        [householdId, householdName, timestamp],
      );
      await client.query(
        `INSERT INTO uangrumah.users
          (id, email, name, password_hash, created_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [userId, email, name, passwordHash, timestamp],
      );
      await client.query(
        `INSERT INTO uangrumah.household_members
          (household_id, user_id, role, created_at)
         VALUES ($1, $2, 'owner', $3)`,
        [householdId, userId, timestamp],
      );
      await seedHousehold(client, householdId);
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "UNKNOWN";
    if (message === "SETUP_COMPLETE") {
      return NextResponse.json(
        { error: "Server sudah disiapkan. Silakan masuk." },
        { status: 409 },
      );
    }
    return NextResponse.json(
      { error: "Penyiapan server gagal diproses." },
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
        householdName,
        role: "owner",
      },
    },
    { status: 201 },
  );
}
