import { after, before } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomBytes, randomUUID } from "node:crypto";

Object.assign(process.env, {
  NODE_ENV: "test",
  APP_URL: "http://localhost:3000",
  GOOGLE_CLIENT_ID: "",
  SMTP_HOST: "",
  SMTP_PORT: "1025",
  BREVO_SMTP_KEY: "",
  SMTP_USER: "",
  SMTP_PASS: "",
  MAIL_FROM: "",
  TOTP_KEY: randomBytes(32).toString("hex"),
  DATA_CONTROLLER: "",
  PRIVACY_EMAIL: "",
  ALERT_EMAIL: "",
});
const schema = "test_" + randomUUID().replaceAll("-", "");
const url = new URL(process.env.DATABASE_URL);
url.searchParams.set("options", "-c search_path=" + schema);
process.env.DATABASE_URL = url.href;
const { db } = await import("../src/db/db.js");
const { migrate } = await import("../src/db/migrate.js");
const { app } = await import("../src/app.js");
let server;
before(async () => {
  await db.query("CREATE SCHEMA " + schema);
  await migrate();
  await migrate();
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
});
after(async () => {
  server?.close();
  try {
    await db.query("DROP SCHEMA " + schema + " CASCADE");
  } finally {
    await db.end();
  }
});
function client() {
  const cookies = new Map();
  return async (method, path, body, expected = 200) => {
    const response = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api" + path,
      {
        method,
        headers: {
          cookie: [...cookies.values()].join("; "),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      },
    );
    const result = await response.text();
    assert.equal(response.status, expected, method + " " + path + " " + result);
    for (const item of response.headers.getSetCookie()) {
      const pair = item.split(";")[0];
      cookies.set(pair.split("=")[0], pair);
    }
    return result && JSON.parse(result);
  };
}
const register = (call, name) =>
  call(
    "POST",
    "/auth/register",
    { name, email: name + "@example.org", password: "test-only-123" },
    201,
  );
export { db, client, register };
