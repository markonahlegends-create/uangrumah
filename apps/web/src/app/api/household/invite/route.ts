import { NextResponse } from "next/server";
import { canManage, createInviteCode, getCurrentUser } from "@/server/auth";
import { nowIso, query } from "@/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Belum login." }, { status: 401 });
  }
  if (!canManage(user)) {
    return NextResponse.json(
      { error: "Hanya owner/admin yang dapat membuat undangan." },
      { status: 403 },
    );
  }

  const code = createInviteCode();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  await query(
    `INSERT INTO uangrumah.invites
      (code, household_id, role, expires_at, created_by, created_at)
     VALUES ($1, $2, 'member', $3, $4, $5)`,
    [code, user.householdId, expiresAt, user.id, nowIso()],
  );

  return NextResponse.json({ code, role: "member", expiresAt }, { status: 201 });
}