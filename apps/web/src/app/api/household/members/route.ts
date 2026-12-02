import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { listHouseholdMembers } from "@/server/sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Belum login." }, { status: 401 });
  }
  return NextResponse.json({
    members: await listHouseholdMembers(user.householdId),
  });
}