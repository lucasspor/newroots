import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";

test("produção exige HTTPS e restringe a origem das gravações", async (t) => {
  process.env.NODE_ENV = "production";
  process.env.APP_URL = "https://newroots.example.org";
  const { app } = await import("../src/app.js");
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const url =
    "http://127.0.0.1:" + server.address().port + "/api/auth/recovery/config";
  const tls = { "X-Forwarded-Proto": "https" };
  assert.equal((await fetch(url)).status, 400);
  const response = await fetch(url, { headers: tls });
  assert.equal(response.status, 200);
  assert.match(
    response.headers.get("strict-transport-security"),
    /max-age=31536000/,
  );
  assert.match(
    response.headers.get("content-security-policy"),
    /frame-ancestors 'none'/,
  );
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("cache-control"), "no-store");
  const request = (origin) =>
    fetch(url.replace("/recovery/config", "/login"), {
      method: "POST",
      headers: { ...tls, origin, "Content-Type": "application/json" },
      body: "{}",
    });
  assert.equal((await request("https://other.example.org")).status, 415);
  assert.equal((await request(process.env.APP_URL)).status, 400);
});
