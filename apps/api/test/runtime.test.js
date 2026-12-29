import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtemp,
  readFile,
  stat,
  writeFile,
  readdir,
  utimes,
  rm,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseEnv } from "node:util";
import { randomUUID } from "node:crypto";
import {
  newLocalEnv,
  initLocal,
  localPlan,
} from "../../../scripts/local-config.js";
import { prune, backup } from "../../../scripts/operations.js";
import { publicContact, appOrigin } from "../src/authConfig.js";

async function temporary(t) {
  const path = await mkdtemp(join(tmpdir(), "newroots-test-"));
  t.after(() => rm(path, { recursive: true, force: true }));
  return path;
}
test("configuração local gera segredos distintos e preserva o arquivo existente", async (t) => {
  const file = join(await temporary(t), ".env");
  assert.equal(initLocal(file), true);
  const content = await readFile(file, "utf8");
  assert.equal(initLocal(file), false);
  assert.equal(await readFile(file, "utf8"), content);
  assert.equal((await stat(file)).mode & 0o077, 0);
  const env = parseEnv(content);
  assert.match(env.TOTP_KEY, /^[a-f0-9]{64}$/);
  assert.notEqual(env.TOTP_KEY, parseEnv(newLocalEnv()).TOTP_KEY);
});
test("inicialização local respeita portas e recusa banco remoto e produção", () => {
  const env = parseEnv(newLocalEnv());
  const plan = localPlan({
    ...env,
    PORT: "3031",
    APP_URL: "http://localhost:3030",
  });
  assert.deepEqual(plan, {
    web: 3030,
    api: 3031,
    host: "localhost",
    origin: "http://localhost:3030",
  });
  for (const changes of [
    { PORT: "3000" },
    { NODE_ENV: "production" },
    { APP_URL: "https://example.org" },
    { DATABASE_URL: env.DATABASE_URL.replace("127.0.0.1", "example.org") },
    { POSTGRES_PASSWORD: "wrong" },
  ])
    assert.throws(() => localPlan({ ...env, ...changes }));
});
test("origem e contato público não divulgam credenciais", () => {
  const env = {
    APP_URL: "https://example.org/",
    DATA_CONTROLLER: "Equipe",
    PRIVACY_EMAIL: "dev@example.org",
  };
  assert.equal(appOrigin(env), "https://example.org");
  assert.equal(appOrigin({ APP_URL: "https://user:pass@example.org/" }), null);
  assert.equal(
    appOrigin({ APP_URL: "http://localhost", NODE_ENV: "production" }),
    null,
  );
  assert.deepEqual(publicContact(env), {
    controller: "Equipe",
    email: "dev@example.org",
  });
  assert.deepEqual(publicContact({ ...env, PRIVACY_EMAIL: "invalid" }), {});
});
test("retenção opcional preserva backups manuais e recentes", async (t) => {
  const dir = await temporary(t);
  const old = Date.now() - 3 * 86400000;
  const name = "nr-" + old + "-" + randomUUID() + ".gpg";
  for (const file of [
    name,
    "manual.gpg",
    "nr-" + Date.now() + "-" + randomUUID() + ".gpg",
  ]) {
    const path = join(dir, file);
    await writeFile(path, "teste");
    await utimes(path, new Date(old), new Date(old));
  }
  await prune(dir, null);
  assert.equal((await readdir(dir)).length, 3);
  await prune(dir, 2);
  const files = await readdir(dir);
  assert.equal(files.length, 2);
  assert(files.includes("manual.gpg") && !files.includes(name));
  await assert.rejects(backup({ BACKUP_RETENTION_DAYS: "-1" }), /Retenção/);
  await assert.rejects(
    backup({ BACKUP_DIR: dir, BACKUP_COPY_DIR: dir, BACKUP_KEY_FILE: dir }),
    /Separação/,
  );
});

import {
  setup,
  readConfig,
  missing,
  apiSettings,
  checkStorage,
} from "../../../scripts/production-config.js";
import { writeTimers } from "../../../scripts/timers.js";
import { legalInfo } from "../src/authConfig.js";
import { mkdir, appendFile, chmod } from "node:fs/promises";

test("produção preserva segredos e recusa acesso compartilhado", async (t) => {
  const dir = await temporary(t);
  setup(dir);
  const first = readConfig(dir);
  assert.throws(() => setup(dir));
  assert.equal(first.TOTP_KEY, readConfig(dir).TOTP_KEY);
  assert(missing(first).includes("APP_URL"));
  await chmod(join(dir, "backup"), 0o644);
  assert.throws(() => readConfig(dir), /Permissões/);
});
test("a API recebe só as configurações necessárias e documentos revisados", async (t) => {
  const dir = await temporary(t);
  setup(dir);
  await appendFile(
    join(dir, "production.env"),
    `
APP_URL=https://app.example.org
PRIVACY_EMAIL=privacy@example.org
DATA_CONTROLLER=Equipe
LEGAL_REVIEW_DATE=2025-01-01
LEGAL_BASES=Exemplo
INTERNATIONAL_TRANSFERS=Exemplo
BACKUP_RETENTION_DAYS=20
PG_DATA_DIR=/var/lib/newroots
BACKUP_DIR=/var/backups/newroots
BACKUP_COPY_DIR=/mnt/backup
`,
  );
  const env = readConfig(dir);
  assert.deepEqual(missing(env), []);
  const api = apiSettings(env);
  assert.equal(api.BACKUP_KEY_FILE, undefined);
  assert(!JSON.stringify(api).includes(env.POSTGRES_PASSWORD));
  assert.equal(new URL(api.DATABASE_URL).username, "newroots_app");
  assert.equal(legalInfo(api).days, 20);
  assert.equal(legalInfo({ ...api, LEGAL_REVIEW_DATE: "" }), null);
  assert.equal(legalInfo({ ...api, NODE_ENV: "development" }), null);
});
test("armazenamento recusa disco sem criptografia e cópia no mesmo dispositivo", async (t) => {
  const dir = await temporary(t);
  const env = {};
  for (const key of [
    "PG_DATA_DIR",
    "BACKUP_DIR",
    "BACKUP_COPY_DIR",
    "SECRETS_DIR",
  ]) {
    env[key] = join(dir, key);
    await mkdir(env[key]);
  }
  assert.throws(() => checkStorage(env, () => "overlay"), /criptografado/);
  assert.throws(
    () =>
      checkStorage(env, (cmd) =>
        cmd === "findmnt" ? "/dev/example" : "crypt\ndisk",
      ),
    /externa/,
  );
});
test("agendamentos separados e persistentes não gravam credenciais", async (t) => {
  const dir = await temporary(t);
  writeTimers(dir, "/srv/secret");
  for (const job of ["health", "backup"]) {
    const unit = await readFile(
      join(dir, "newroots-" + job + ".service"),
      "utf8",
    );
    const timer = await readFile(
      join(dir, "newroots-" + job + ".timer"),
      "utf8",
    );
    assert(unit.includes("scripts/production.js " + job));
    assert(!unit.includes("PASSWORD"));
    assert(timer.includes("Persistent=true"));
    assert(timer.includes(job === "health" ? "*:0/10" : "03:15:00"));
  }
});
