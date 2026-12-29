import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { TOTP } from "otpauth";
import mailer from "nodemailer";
import { db, client, register } from "./helpers.js";
import { purgeExpired } from "../src/security.js";
const profile = {
  name: "Ana Silva",
  city: "",
  destination: "",
  photo: "",
  notifications: false,
  nickname: "@Ana_1",
  tags: ["Dev", "Café", "Leitura", "Viajar", "Remoto"],
};
const password = "test-only-123";
test("perfil único, limite de tags e consentimento por campo", async () => {
  const a = client(),
    b = client();
  await register(a, "ana");
  await register(b, "bia");
  const me = await a("PATCH", "/auth/me", profile);
  assert.equal(me.nickname, "@ana_1");
  await b("PATCH", "/auth/me", { ...profile, nickname: "ana_1" }, 409);
  for (const data of [
    { tags: [...profile.tags, "6"] },
    { tags: ["Dev", "dev"] },
    { nickname: "@" },
  ])
    await a("PATCH", "/auth/me", { ...profile, ...data }, 400);
  const group = await a(
    "POST",
    "/groups",
    { name: "Turma", city: "Recife" },
    201,
  );
  await b("POST", "/groups/join", { inviteCode: group.inviteCode });
  const person = (await b("GET", "/groups"))[0].people.find(
    (p) => p.id === me.id,
  );
  assert.deepEqual(person.tags, profile.tags);
  assert.equal(person.email, undefined);
  const job = await a(
    "POST",
    "/applications",
    {
      groupId: group.id,
      role: "Dev",
      company: "Acme",
      city: "Recife",
      address: "Rua A",
      latitude: 1,
      longitude: 2,
      notes: "Pessoal",
      interviewDate: "2027-03-01T12:30",
    },
    201,
  );
  const path = "/applications/" + job.id;
  const [shared] = await b("GET", "/applications?scope=visible");
  assert.equal(shared.latitude, null);
  assert.equal(shared.address, "");
  assert.equal(shared.notes, "");
  assert.equal(shared.interviewDate, null);
  await a("PATCH", path, {
    shareAddress: true,
    shareNotes: true,
    responseNote: "Teste",
  });
  const visible = await b("GET", path);
  assert.equal(visible.address, job.address);
  assert.equal(visible.responseNote, "Teste");
  assert.equal(visible.interviewDate, null);
  await a("PATCH", path, { groupId: null });
  await a("PATCH", path, { groupId: group.id });
  assert.equal((await b("GET", path)).notes, "");
  assert.equal((await a("GET", path)).notes, job.notes);
});
test("confirmação de e-mail, exportação, revogação e retenção", async (t) => {
  const a = client(),
    b = client();
  const user = await register(a, "export");
  await b("POST", "/auth/login", { email: user.email, password });
  const previous = (await a("GET", "/auth/security")).sessions.find(
    (s) => !s.current,
  );
  await a("DELETE", "/auth/sessions/" + previous.id, {}, 204);
  await b("GET", "/auth/me", undefined, 401);
  let code;
  Object.assign(process.env, {
    SMTP_HOST: "localhost",
    SMTP_PORT: "1025",
    MAIL_FROM: "test@example.org",
    APP_URL: "http://localhost:3000",
  });
  t.mock.method(mailer, "createTransport", () => ({
    sendMail: async (msg) => {
      code = msg.text.match(/\d{6}/)[0];
    },
  }));
  await a("POST", "/auth/verification", {}, 204);
  await a("POST", "/auth/verification/confirm", { code }, 204);
  await a("POST", "/auth/verification/confirm", { code }, 403);
  const data = await a("GET", "/auth/export");
  assert.equal(data.profile.verified, true);
  assert.doesNotMatch(
    JSON.stringify(data),
    /password_hash|token_hash|totp_secret|recovery_codes/,
  );
  await db.query(
    "UPDATE security_events SET occurred_at=now()-interval '91 days' WHERE user_id=$1",
    [user.id],
  );
  await purgeExpired(db);
  assert.deepEqual((await a("GET", "/auth/security")).events, []);
});
test("segundo fator, ativação, login e recuperação de uso único", async () => {
  process.env.TOTP_KEY = randomBytes(32).toString("hex");
  const a = client(),
    b = client();
  const { email } = await register(a, "totp");
  const { secret } = await a("POST", "/auth/totp/start", { password });
  const otp = new TOTP({ secret });
  const now = Date.now();
  const { codes } = await a("POST", "/auth/totp/enable", {
    password,
    code: otp.generate({ timestamp: now - 30000 }),
  });
  assert.equal(codes.length, 6);
  await b("POST", "/auth/login", { email, password }, 428);
  await b("POST", "/auth/login", {
    email,
    password,
    code: otp.generate({ timestamp: now }),
  });
  await b("POST", "/auth/logout", {}, 204);
  await b("POST", "/auth/login", { email, password, code: codes[0] });
  await b(
    "PATCH",
    "/auth/password",
    { currentPassword: password, password: "new-secret", code: codes[0] },
    403,
  );
  await b("POST", "/auth/totp/disable", { password, code: codes[1] });
  assert.equal((await b("GET", "/auth/me")).twoFactor, false);
  await a("GET", "/auth/me", undefined, 401);
});
