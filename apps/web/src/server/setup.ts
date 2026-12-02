import "server-only";

import { query } from "./db";

export async function isSetupComplete() {
  const result = await query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM uangrumah.users",
  );
  return Number(result.rows[0]?.count ?? 0) > 0;
}