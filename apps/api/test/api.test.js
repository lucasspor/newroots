import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";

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
  let cookie = "";
  return async (method, path, body, expected = 200) => {
    const response = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api" + path,
      {
        method,
        headers: { cookie, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
    );
    const result = await response.text();
    assert.equal(response.status, expected, method + " " + path + " " + result);
    if (response.headers.has("set-cookie"))
      cookie = response.headers.get("set-cookie").split(";")[0];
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
test("cadastro, sessão, logout e login", async () => {
  const call = client();
  await call("GET", "/health");
  await call("GET", "/auth/me", undefined, 401);
  const user = await register(call, "ana");
  assert.deepEqual(await call("GET", "/auth/me"), user);
  const profile = {
    name: "Ana Souza",
    city: "Recife",
    destination: "Curitiba",
    notifications: true,
    photo: "",
  };
  await call("PATCH", "/auth/me", profile);
  Object.assign(user, profile);
  assert.equal(user.password_hash, undefined);
  await call("POST", "/auth/logout", {}, 204);
  await call("GET", "/applications", undefined, 401);
  await call("POST", "/auth/login", {
    email: user.email,
    password: "test-only-123",
  });
  assert.deepEqual(await call("GET", "/auth/me"), user);
});
test("convite, visibilidade, filtros, entrevista e respostas", async () => {
  const owner = client(),
    friend = client(),
    other = client();
  await register(owner, "lucas");
  await register(friend, "bia");
  await register(other, "leo");
  const city = "São Paulo";
  const group = await owner("POST", "/groups", { name: "Mudança", city }, 201);
  await friend("POST", "/groups/join", { inviteCode: group.inviteCode });
  const data = {
    city,
    neighborhood: "Moema",
    region: "Sul",
    company: "Exemplo",
    role: "Dev",
  };
  await owner("POST", "/applications", data, 201);
  const shared = { ...data, groupId: group.id };
  await other("POST", "/applications", shared, 403);
  const job = await owner("POST", "/applications", shared, 201);
  assert.equal(job.status, "Candidatura enviada");
  assert.deepEqual(
    (await friend("GET", "/applications?scope=visible")).map((a) => a.id),
    [job.id],
  );
  assert.deepEqual(await other("GET", "/applications?scope=visible"), []);
  const path = "/applications/" + job.id;
  await other("GET", path, undefined, 404);
  await friend("PATCH", path, { status: "Aprovado" }, 404);
  await friend("DELETE", path, {}, 404);
  await owner("PATCH", path, { status: "inexistente" }, 400);
  const interviewDate = "2027-05-13T14:00";
  await owner("PATCH", path, {
    interviewDate,
    responseState: "sim",
    responseNote: "RH",
    status: "Entrevista marcada",
  });
  assert.equal((await friend("GET", path)).interviewDate, interviewDate);
  const filter =
    "/applications?groupId=" +
    group.id +
    "&city=" +
    encodeURIComponent(city) +
    "&region=Sul";
  assert.equal((await friend("GET", filter + "&neighborhood=Moema")).length, 1);
  assert.deepEqual(await friend("GET", filter + "&neighborhood=Centro"), []);
  assert.deepEqual(await other("GET", filter), []);
  const [summary] = await friend("GET", "/groups");
  assert.equal(summary.inviteCode, null);
  assert.equal(summary.people[0].responses, 1);
  assert.equal(summary.people[0].applications, 1);
  await owner("DELETE", path, {}, 204);
  assert.equal((await owner("GET", "/applications")).length, 1);
});
