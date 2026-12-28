import { app } from "./app.js";
import { db } from "./db/db.js";
await db.query("SELECT 1 FROM applications LIMIT 0");
const port = Number(process.env.PORT || 3001);
const server = app.listen(port, "127.0.0.1", () =>
  console.log("API Newroots em http://127.0.0.1:" + port + "/api"),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => server.close(() => db.end()));
