import { NextResponse } from "next/server";
import { getDatabase } from "@/server/db";

export const runtime = "nodejs";

export async function GET() {
  const result = getDatabase().prepare("SELECT 1 AS ok").get() as { ok: number };
  return NextResponse.json({
    ok: result.ok === 1,
    service: "uangrumah-lan",
    time: new Date().toISOString(),
  });
}
