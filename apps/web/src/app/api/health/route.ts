import { NextResponse } from "next/server";
import { query } from "@/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await query<{ ok: number }>("SELECT 1 AS ok");
    return NextResponse.json({
      ok: result.rows[0]?.ok === 1,
      service: "uangrumah-vercel",
      database: "postgresql",
      time: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        service: "uangrumah-vercel",
        database: "postgresql",
        time: new Date().toISOString(),
      },
      { status: 503 },
    );
  }
}