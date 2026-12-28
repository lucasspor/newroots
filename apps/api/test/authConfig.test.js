import test from "node:test";
import assert from "node:assert/strict";
import { googleClientId, mailConfig } from "../src/authConfig.js";
const local = {
  APP_URL: "http://localhost:5173",
  SMTP_HOST: "127.0.0.1",
  SMTP_PORT: "1025",
  MAIL_FROM: "test@example.org",
};
test("configuração de e-mail local e de produção", () => {
  assert.equal(mailConfig(local).transport.port, 1025);
  const prod = {
    ...local,
    NODE_ENV: "production",
    SMTP_HOST: "smtp.example.org",
    SMTP_PORT: "587",
  };
  assert.deepEqual(mailConfig(prod).issues, [
    "APP_URL",
    "SMTP_USER",
    "SMTP_PASS",
  ]);
  const ready = mailConfig({
    ...prod,
    APP_URL: "https://app.example.org",
    SMTP_USER: "user",
    SMTP_PASS: "fixture",
  });
  assert.deepEqual(ready.issues, []);
  assert.equal(ready.transport.requireTLS, true);
  assert.equal(ready.origin, "https://app.example.org");
});
test("configuração inválida não expõe valores nem ativa provedores", () => {
  const bad = mailConfig({
    ...local,
    APP_URL: "invalid",
    SMTP_PORT: "65536",
    SMTP_PASS: "fixture",
    MAIL_FROM: "invalid",
  });
  assert.deepEqual(bad, {
    issues: ["APP_URL", "SMTP_PORT", "SMTP_USER", "MAIL_FROM"],
  });
  assert.equal(googleClientId({ GOOGLE_CLIENT_ID: "wrong" }), null);
  assert.equal(
    googleClientId({ GOOGLE_CLIENT_ID: "123-demo.apps.googleusercontent.com" }),
    "123-demo.apps.googleusercontent.com",
  );
});
