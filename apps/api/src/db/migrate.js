import { fileURLToPath } from "node:url";
import { readdir, readFile } from "node:fs/promises";
import { db, transaction } from "./db.js";
export async function migrate() {
  const dir = new URL("./migrations/", import.meta.url);
  await transaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(762903)");
    await client.query(
      "CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY)",
    );
    for (const file of (await readdir(dir))
      .filter((f) => f.endsWith(".sql"))
      .sort()) {
      if (
        (await client.query("SELECT 1 FROM migrations WHERE name=$1", [file]))
          .rowCount
      )
        continue;
      await client.query(await readFile(new URL(file, dir), "utf8"));
      await client.query("INSERT INTO migrations VALUES ($1)", [file]);
      console.log("Migração aplicada", file);
    }
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  await migrate().finally(() => db.end());
