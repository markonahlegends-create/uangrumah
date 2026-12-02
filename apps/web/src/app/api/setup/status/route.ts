import { NextResponse } from "next/server";
import { isSetupComplete } from "@/server/setup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ setupComplete: await isSetupComplete() });
}