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
test("troca exige senha atual, preserva perfil e encerra as sessões", async () => {
  const a = client(),
    b = client();
  const user = await register(a, "change");
  const currentPassword = "test-only-123",
    password = "new-password";
  const login = { email: user.email, password: currentPassword };
  await b("POST", "/auth/login", login);
  await a(
    "PATCH",
    "/auth/password",
    { currentPassword: "incorrect", password },
    403,
  );
  await a(
    "PATCH",
    "/auth/password",
    { currentPassword, password: "short" },
    400,
  );
  await a("PATCH", "/auth/password", { currentPassword, password }, 204);
  await b("GET", "/groups", undefined, 401);
  await a("GET", "/auth/me", undefined, 401);
  await a("POST", "/auth/login", login, 401);
  assert.deepEqual(
    await a("POST", "/auth/login", { email: user.email, password }),
    user,
  );
});

test("recuperação por SMTP, expiração, uso único e sessões", async (t) => {
  const mail = (await import("nodemailer")).default;
  const sent = [];
  t.mock.method(mail, "createTransport", () => ({
    sendMail: async (message) => sent.push(message),
  }));
  const env = {
    NODE_ENV: "test",
    SMTP_USER: "",
    SMTP_PASS: "",
    SMTP_PORT: "1025",
    SMTP_HOST: "127.0.0.1",
    MAIL_FROM: "teste@example.org",
    APP_URL: "http://localhost:5173",
  };
  for (const [key, value] of Object.entries(env)) {
    const old = process.env[key];
    t.after(() => {
      if (old === undefined) delete process.env[key];
      else process.env[key] = old;
    });
    process.env[key] = value;
  }
  const a = client(),
    b = client();
  const { email, id } = await register(a, "reset");
  process.env.APP_URL = "invalid";
  assert.deepEqual(await b("GET", "/auth/recovery/config"), { enabled: false });
  await b("POST", "/auth/forgot-password", { email }, 503);
  process.env.APP_URL = env.APP_URL;
  assert.deepEqual(await b("GET", "/auth/recovery/config"), { enabled: true });
  const request = () => b("POST", "/auth/forgot-password", { email }, 204);
  await b(
    "POST",
    "/auth/forgot-password",
    { email: "unknown@example.org" },
    204,
  );
  assert.equal(sent.length, 0);
  await request();
  await request();
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, email);
  const tokenFrom = (m) => m.text.match(/#token=([a-f0-9]{64})/)[1];
  const reset = (token, status) =>
    b(
      "POST",
      "/auth/reset-password",
      { token, password: "new-password" },
      status,
    );
  await db.query(
    "UPDATE password_resets SET expires_at=now()-interval '1 minute' WHERE user_id=$1",
    [id],
  );
  await reset(tokenFrom(sent[0]), 400);
  await request();
  await reset(tokenFrom(sent[1]), 204);
  await reset(tokenFrom(sent[1]), 400);
  await a("GET", "/auth/me", undefined, 401);
  await a("POST", "/auth/login", { email, password: "test-only-123" }, 401);
  assert.equal(
    (await a("POST", "/auth/login", { email, password: "new-password" })).id,
    id,
  );
});

test("Google simulado: valida identidade e separa contas por sub", async (t) => {
  const { OAuth2Client } = await import("google-auth-library");
  const old = process.env.GOOGLE_CLIENT_ID;
  t.after(() => {
    if (old) process.env.GOOGLE_CLIENT_ID = old;
    else delete process.env.GOOGLE_CLIENT_ID;
  });
  delete process.env.GOOGLE_CLIENT_ID;
  const call = client(),
    existing = client();
  assert.equal((await call("GET", "/auth/google/config")).clientId, null);
  const local = await register(existing, "local");
  process.env.GOOGLE_CLIENT_ID = "test.apps.googleusercontent.com";
  const identity = {
    sub: "unique-google-user",
    name: "Jane",
    email: "jane@example.com",
    email_verified: true,
  };
  t.mock.method(
    OAuth2Client.prototype,
    "verifyIdToken",
    async ({ audience }) => {
      assert.equal(audience, process.env.GOOGLE_CLIENT_ID);
      return { getPayload: () => identity };
    },
  );
  const signin = async (status, changes = {}) => {
    const { nonce } = await call("GET", "/auth/google/config");
    Object.assign(identity, { nonce }, changes);
    return call("POST", "/auth/google", { credential: "fixture" }, status);
  };
  await signin(403, { nonce: "wrong" });
  await signin(403, { email_verified: false });
  const user = await signin(200, { email_verified: true });
  assert.equal(user.hasPassword, false);
  assert.deepEqual(await call("GET", "/auth/me"), user);
  await call("POST", "/auth/logout", {}, 204);
  assert.equal((await signin(200)).id, user.id);
  await call(
    "POST",
    "/auth/login",
    { email: user.email, password: "test-only-123" },
    401,
  );
  await signin(409, { sub: "other-sub", email: local.email });
  assert.equal((await existing("GET", "/auth/me")).id, local.id);
  const remove = async (status) => {
    identity.nonce = (await call("GET", "/auth/google/config")).nonce;
    await call(
      "DELETE",
      "/auth/me",
      { credential: "fixture", confirmation: "EXCLUIR" },
      status,
    );
  };
  await remove(403);
  identity.sub = "unique-google-user";
  await remove(204);
  await call("GET", "/auth/me", undefined, 401);
});

test("exclusão remove só dados pessoais e preserva os demais participantes", async () => {
  const owner = client(),
    friend = client(),
    other = client();
  const user = await register(owner, "owner");
  const successor = await register(friend, "successor");
  const outsider = await register(other, "outsider");
  const group = await owner(
    "POST",
    "/groups",
    { name: "Juntos", city: "Natal" },
    201,
  );
  const solo = await owner(
    "POST",
    "/groups",
    { name: "Solo", city: "Natal" },
    201,
  );
  await friend("POST", "/groups/join", { inviteCode: group.inviteCode });
  const job = {
    role: "Dev",
    company: "Newroots",
    city: "Natal",
    groupId: group.id,
  };
  await owner("POST", "/applications", job, 201);
  const kept = await friend("POST", "/applications", job, 201);
  const body = { confirmation: "EXCLUIR", password: "test-only-123" };
  await owner("DELETE", "/auth/me", { ...body, confirmation: "" }, 400);
  await owner("DELETE", "/auth/me", { ...body, password: "incorrect" }, 403);
  await owner("DELETE", "/auth/me", body, 409);
  await owner(
    "DELETE",
    "/auth/me",
    { ...body, transfers: { [group.id]: outsider.id } },
    409,
  );
  assert.equal((await owner("GET", "/groups")).length, 2);
  await owner(
    "DELETE",
    "/auth/me",
    { ...body, transfers: { [group.id]: successor.id } },
    204,
  );
  await owner("GET", "/auth/me", undefined, 401);
  await owner(
    "POST",
    "/auth/login",
    { email: user.email, password: body.password },
    401,
  );
  assert.equal(
    (await db.query("SELECT FROM groups WHERE id=$1", [solo.id])).rowCount,
    0,
  );
  const [updated] = await friend("GET", "/groups");
  assert.equal(updated.members, 1);
  assert.ok(updated.inviteCode && updated.inviteCode !== group.inviteCode);
  assert.deepEqual(
    (await friend("GET", "/applications?groupId=" + group.id)).map((a) => a.id),
    [kept.id],
  );
});

test("histórico de etapas, privacidade, compartilhamento e exclusão", async () => {
  const owner = client(),
    friend = client(),
    guest = client();
  await register(owner, "historico");
  await register(friend, "colega");
  const group = await owner(
    "POST",
    "/groups",
    { name: "Equipe", city: "Recife" },
    201,
  );
  await friend("POST", "/groups/join", { inviteCode: group.inviteCode });
  const job = await owner(
    "POST",
    "/applications",
    {
      role: "Analista",
      company: "Exemplo",
      city: "Recife",
    },
    201,
  );
  const path = "/applications/" + job.id;
  const history = path + "/history";
  const [initial] = await owner("GET", history);
  assert.equal(initial.type, "created");
  assert.equal(initial.recordedAt, job.createdAt);
  assert.equal(initial.status, "Candidatura enviada");
  await guest("GET", history, undefined, 401);
  await friend("GET", history, undefined, 404);
  await owner("PATCH", path, { status: "Em análise", groupId: group.id });
  await owner("PATCH", path, {
    status: "Em análise",
    responseState: "sim",
    notes: "Retorno",
  });
  await owner("PATCH", path, { interviewDate: "2027-05-13T14:00" });
  await friend("PATCH", path, { status: "Aprovado" }, 404);
  await owner("PATCH", path, { status: "Não existe" }, 400);
  await owner("PATCH", path, { status: "Entrevista marcada" });
  const events = await owner("GET", history);
  assert.deepEqual(
    events.map((e) => [e.previousStatus, e.status]),
    [
      ["Em análise", "Entrevista marcada"],
      ["Candidatura enviada", "Em análise"],
      [null, "Candidatura enviada"],
    ],
  );
  assert.ok(events.every((e) => Number.isFinite(Date.parse(e.recordedAt))));
  assert.deepEqual(await friend("GET", history), events);
  await owner("PATCH", path, { groupId: null });
  await friend("GET", history, undefined, 404);
  assert.deepEqual(await owner("GET", history), events);
  await owner("DELETE", path, {}, 204);
  await owner("GET", history, undefined, 404);
  assert.equal(
    (
      await db.query(
        "SELECT FROM application_history WHERE application_id=$1",
        [job.id],
      )
    ).rowCount,
    0,
  );
});
