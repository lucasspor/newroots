import { purgeExpired } from "./security.js";
import { app } from "./app.js";
import { db } from "./db/db.js";
await db.query("SELECT 1 FROM applications LIMIT 0");
await purgeExpired(db);
setInterval(
  () =>
    purgeExpired(db).catch(() =>
      console.error("Falha na limpeza de registros expirados"),
    ),
  3600000,
).unref();
const port = Number(process.env.PORT || 3001);
const server = app.listen(port, "127.0.0.1", () =>
  console.log("API Newroots em http://127.0.0.1:" + port + "/api"),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => server.close(() => db.end()));
