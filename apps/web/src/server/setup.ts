import "server-only";

import { getDatabase } from "./db";

export function isSetupComplete() {
  const row = getDatabase()
    .prepare("SELECT COUNT(*) AS count FROM users")
    .get() as { count: number };
  return row.count > 0;
}