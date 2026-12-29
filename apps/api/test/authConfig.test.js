import test from "node:test";
import assert from "node:assert/strict";
import { client, db } from "./helpers.js";
const password = "test-account-431";
const body = { name: "Ana Lima", nickname: "Ana_34", password };
test("cadastro sem e-mail, login normalizado e códigos privados", async () => {
  const a = client(),
    b = client();
  const { user, codes } = await a("POST", "/auth/register", body, 201);
  assert.equal(user.nickname, "@ana_34");
  assert.equal(user.email, null);
  assert.equal(new Set(codes).size, 5);
  assert.deepEqual(await a("GET", "/auth/me"), user);
  await b("POST", "/auth/register", { ...body, nickname: "@ANA_34" }, 409);
  await b("POST", "/auth/register", { ...body, nickname: "x!" }, 400);
  await b("POST", "/auth/login", { login: "ANA_34", password });
  await b("POST", "/auth/login", { login: "@ana_34", password });
  const {
    rows: [stored],
  } = await db.query("SELECT password_codes FROM users WHERE id=$1", [user.id]);
  assert(!stored.password_codes.includes(codes[0]));
  assert(!JSON.stringify(await a("GET", "/auth/export")).includes(codes[0]));
  await a(
    "PATCH",
    "/auth/me",
    {
      name: body.name,
      city: "",
      destination: "",
      photo: "",
      nickname: "",
      notifications: false,
    },
    400,
  );
});
test("recuperação consome uma vez, encerra sessões e permite substituir os códigos", async () => {
  const a = client(),
    b = client();
  const { codes } = await a(
    "POST",
    "/auth/register",
    { ...body, nickname: "teste_2" },
    201,
  );
  const login = "teste_2",
    reset = { login, recoveryCode: codes[0], password: "test-new-234" };
  await b("POST", "/auth/reset-password", { ...reset, login: "outro" }, 400);
  await b("POST", "/auth/reset-password", reset, 204);
  await a("GET", "/auth/me", undefined, 401);
  await b("POST", "/auth/reset-password", reset, 400);
  await b("POST", "/auth/login", { login, password }, 401);
  await b("POST", "/auth/login", { login, password: reset.password });
  assert.equal((await b("GET", "/auth/security")).remainingCodes, 4);
  await b("POST", "/auth/password-codes", { password }, 403);
  const next = await b("POST", "/auth/password-codes", {
    password: reset.password,
  });
  await a(
    "POST",
    "/auth/reset-password",
    { ...reset, recoveryCode: codes[1] },
    400,
  );
  await a(
    "POST",
    "/auth/reset-password",
    { ...reset, recoveryCode: next.codes[0] },
    204,
  );
});
test("provedores e recuperação por link foram desativados", async () => {
  const a = client();
  for (const path of ["google", "forgot-password", "verification"])
    await a("POST", "/auth/" + path, {}, 401);
  await a(
    "POST",
    "/auth/reset-password",
    { token: "f".repeat(64), password },
    400,
  );
});
test("migração local preserva a conta antiga e não reabre acesso após definir senha", async () => {
  const { migrateAccount } = await import("../src/migrateAccount.js");
  const email = "old@example.org";
  const {
    rows: [{ id }],
  } = await db.query(
    "INSERT INTO users(name,email,google_sub) VALUES('Antiga',$1,'old') RETURNING id",
    [email],
  );
  const a = client();
  await a("POST", "/auth/login", { login: email, password }, 401);
  const recoveryCode = await migrateAccount(email);
  await a(
    "POST",
    "/auth/reset-password",
    { login: email, recoveryCode, password },
    204,
  );
  assert.equal(
    (await a("POST", "/auth/login", { login: email, password })).id,
    id,
  );
  assert.equal(await migrateAccount(email), null);
});
test("recuperar a senha não desativa o segundo fator", async () => {
  const { TOTP } = await import("otpauth");
  const a = client(),
    b = client(),
    login = "segundo";
  const { codes } = await a(
    "POST",
    "/auth/register",
    { ...body, nickname: login },
    201,
  );
  const { secret } = await a("POST", "/auth/totp/start", { password });
  const reserve = await a("POST", "/auth/totp/enable", {
    password,
    code: new TOTP({ secret }).generate(),
  });
  await a("POST", "/auth/password-codes", { password }, 403);
  const next = "new-test-398";
  await b(
    "POST",
    "/auth/reset-password",
    { login, password: next, recoveryCode: reserve.codes[0] },
    400,
  );
  await b(
    "POST",
    "/auth/reset-password",
    { login, password: next, recoveryCode: codes[0] },
    204,
  );
  await b("POST", "/auth/login", { login, password: next }, 428);
  await b("POST", "/auth/login", {
    login,
    password: next,
    code: reserve.codes[0],
  });
});
