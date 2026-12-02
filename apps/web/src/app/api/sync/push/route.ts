import { NextResponse } from "next/server";
import { canWrite, getCurrentUser } from "@/server/auth";
import { pushMutations, type MutationInput } from "@/server/sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Belum login." }, { status: 401 });
  }
  if (!canWrite(user)) {
    return NextResponse.json(
      { error: "Peran Viewer tidak dapat mengubah data." },
      { status: 403 },
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 1_000_000) {
    return NextResponse.json(
      { error: "Payload sinkronisasi terlalu besar." },
      { status: 413 },
    );
  }

  const body = await request.json().catch(() => null);
  if (!Array.isArray(body?.mutations) || body.mutations.length > 100) {
    return NextResponse.json(
      { error: "Mutation harus berupa array dengan maksimal 100 item." },
      { status: 400 },
    );
  }

  const mutations = body.mutations as MutationInput[];
  const results = await pushMutations(user, mutations);
  return NextResponse.json({ results });
}