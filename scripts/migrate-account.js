import { createInterface } from "node:readline/promises";
import { readConfig } from "./production-config.js";
if (!process.stdin.isTTY || !process.stdout.isTTY)
  throw Error("Use um terminal privado e interativo.");
if (process.argv.includes("--production"))
  process.env.DATABASE_URL = readConfig().DATABASE_URL;
else process.loadEnvFile(".env");
const { db } = await import("../apps/api/src/db/db.js");
const { migrateAccount } = await import("../apps/api/src/migrateAccount.js");
const cli = createInterface({ input: process.stdin, output: process.stdout });
try {
  const email = await cli.question("E-mail da conta antiga sem senha? ");
  const confirm = await cli.question(
    "Identidade confirmada por canal independente? Digite MIGRAR para encerrar sessões e emitir o código único. ",
  );
  if (confirm === "MIGRAR") {
    const code = await migrateAccount(email);
    console.log(
      code
        ? "Entregue em privado e use em Recuperar senha — " + code
        : "Nenhuma conta elegível.",
    );
  }
} finally {
  cli.close();
  await db.end();
}
