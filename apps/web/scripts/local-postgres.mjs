// PostgreSQL lokal untuk pengujian. Bukan bagian dari deployment Vercel.
import fs from "node:fs";
import EmbeddedPostgres from "embedded-postgres";

const databaseDir = "./data/pg";
const port = Number(process.env.TEST_PG_PORT ?? 55432);

const pg = new EmbeddedPostgres({
  databaseDir,
  user: "postgres",
  password: "postgres",
  port,
  persistent: true,
  autoRehydrateSymlinks: true,
});

if (!fs.existsSync(`${databaseDir}/PG_VERSION`)) {
  await pg.initialise();
}
await pg.start();

const client = pg.getPgClient();
await client.connect();
const existing = await client.query(
  "SELECT 1 FROM pg_database WHERE datname = 'uangrumah'",
);
if (existing.rowCount === 0) {
  await pg.createDatabase("uangrumah");
}
await client.end();

console.log(
  `PostgreSQL siap: postgresql://postgres:postgres@127.0.0.1:${port}/uangrumah`,
);

await new Promise(() => {});