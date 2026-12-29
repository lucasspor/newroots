import { spawnSync } from "node:child_process";
import { once } from "node:events";
import { createServer } from "vite";
import { initLocal, localPlan } from "./local-config.js";
let api, web, db;
async function close() {
  await web?.close();
  if (api?.listening) await new Promise((resolve) => api.close(resolve));
  await db?.end();
}
async function start() {
  if (initLocal(".env"))
    console.log("Arquivo .env local criado com senhas aleatórias.");
  process.loadEnvFile(".env");
  let plan;
  try {
    plan = localPlan(process.env);
  } catch (error) {
    console.error(
      error instanceof URIError ? "Confira DATABASE_URL." : error.message,
    );
    process.exitCode = 1;
    return;
  }
  const compose = spawnSync("docker", ["compose", "up", "-d", "--wait", "db"], {
    stdio: "inherit",
  });
  if (compose.status !== 0) throw Error("docker");
  ({ db } = await import("../apps/api/src/db/db.js"));
  const { migrate } = await import("../apps/api/src/db/migrate.js");
  const { app } = await import("../apps/api/src/app.js");
  const { purgeExpired } = await import("../apps/api/src/security.js");
  await migrate();
  await purgeExpired(db);
  setInterval(
    () =>
      purgeExpired(db).catch(() =>
        console.error("Falha na limpeza de registros expirados"),
      ),
    3600000,
  ).unref();
  api = app.listen(plan.api, "127.0.0.1");
  await once(api, "listening");
  web = await createServer({
    root: "apps/web",
    server: { port: plan.web, host: plan.host, strictPort: true },
  });
  await web.listen();
  console.log("Newroots em " + plan.origin);
}
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => close().then(() => process.exit(0)));
start().catch(async (error) => {
  console.error(
    error.code === "EADDRINUSE" || error.message?.includes("already in use")
      ? "Porta ocupada. Encerre os processos anteriores da API e do Vite."
      : "Não foi possível iniciar. Confira Docker, .env e acesso ao PostgreSQL.",
  );
  process.exitCode = 1;
  await close();
});
