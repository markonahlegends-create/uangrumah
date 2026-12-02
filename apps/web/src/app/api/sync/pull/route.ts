import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { pullChanges } from "@/server/sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Belum login." }, { status: 401 });
  }

  const url = new URL(request.url);
  const cursor = Number(url.searchParams.get("cursor") ?? "0");
  const limit = Number(url.searchParams.get("limit") ?? "500");
  const result = await pullChanges(
    user.householdId,
    Number.isFinite(cursor) ? Math.floor(cursor) : 0,
    Number.isFinite(limit) ? Math.floor(limit) : 500,
  );

  return NextResponse.json(result);
}