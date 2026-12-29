import { randomBytes } from "node:crypto";
import { homedir } from "node:os";
import { isAbsolute, join, resolve, sep } from "node:path";
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  statSync,
  realpathSync,
} from "node:fs";
import { parseEnv } from "node:util";
import { execFileSync } from "node:child_process";
import { z } from "zod";
import {
  appOrigin,
  googleClientId,
  mailConfig,
  publicContact,
  legalInfo,
} from "../apps/api/src/authConfig.js";

export const configDir = resolve(
  process.env.NEWROOTS_CONFIG || join(homedir(), ".config/newroots"),
);
const random = () => randomBytes(32).toString("hex");
export function setup(dir = configDir) {
  if (dir === process.cwd() || dir.startsWith(process.cwd() + sep))
    throw Error("Use um cofre fora do projeto.");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (realpathSync(dir) !== dir || statSync(dir).mode & 0o077)
    throw Error("Proteja o diretório de configuração com modo 700.");
  const file = join(dir, "production.env");
  writeFileSync(
    file,
    `APP_URL=
GOOGLE_CLIENT_ID=
SMTP_USER=
BREVO_SMTP_KEY=
MAIL_FROM=
SMTP_TEST_TO=
TOTP_NEXT_KEY=
ALERT_EMAIL=
DATA_CONTROLLER=
PRIVACY_EMAIL=
LEGAL_REVIEW_DATE=
LEGAL_BASES=
INTERNATIONAL_TRANSFERS=
PG_DATA_DIR=
BACKUP_DIR=
BACKUP_COPY_DIR=
BACKUP_RETENTION_DAYS=
`,
    { flag: "wx", mode: 0o600 },
  );
  for (const file of ["database", "runtime", "totp", "backup"]) {
    writeFileSync(join(dir, file), random() + "\n", {
      flag: "wx",
      mode: 0o600,
    });
  }
}
export function readConfig(dir = configDir) {
  const read = (name) => {
    const file = join(dir, name);
    const info = statSync(file);
    if (
      !info.isFile() ||
      realpathSync(file) !== file ||
      info.mode & 0o077 ||
      statSync(dir).mode & 0o077
    )
      throw Error("Permissões do cofre inválidas");
    return readFileSync(file, "utf8").trim();
  };
  const env = parseEnv(read("production.env"));
  const secrets = ["database", "runtime", "totp", "backup"].map(read);
  if (
    !secrets.every((s) => /^[a-f0-9]{64}$/.test(s)) ||
    new Set(secrets).size !== 4
  )
    throw Error("Confira as quatro chaves distintas no cofre.");
  const [password, runtime, totp] = secrets;
  return {
    ...env,
    NODE_ENV: "production",
    PORT: "3001",
    SECRETS_DIR: dir,
    RUN_UID: String(process.getuid()),
    RUN_GID: String(process.getgid()),
    POSTGRES_PASSWORD: password,
    DATABASE_URL:
      "postgresql://newroots:" + password + "@127.0.0.1:5433/newroots",
    RUNTIME_PASSWORD: runtime,
    TOTP_KEY: totp,
    BACKUP_KEY_FILE: join(dir, "backup"),
    COMPOSE_FILE: "compose.production.yaml",
    COMPOSE_PROJECT_NAME: "newroots-production",
    NEWROOTS_DOMAIN: URL.parse(env.APP_URL || "")?.hostname || "",
  };
}
export function missing(env) {
  const issues = new Set(mailConfig(env).issues);
  const origin = appOrigin(env);
  if (
    !origin ||
    new URL(origin).port ||
    !z.hostname().safeParse(env.NEWROOTS_DOMAIN).success ||
    !env.NEWROOTS_DOMAIN.includes(".") ||
    z.ipv4().safeParse(env.NEWROOTS_DOMAIN).success
  )
    issues.add("APP_URL");
  if (!googleClientId(env)) issues.add("GOOGLE_CLIENT_ID");
  if (!env.BREVO_SMTP_KEY && !env.SMTP_PASS) issues.add("BREVO_SMTP_KEY");
  if (!publicContact(env).controller)
    issues.add("DATA_CONTROLLER / PRIVACY_EMAIL");
  if (!z.email().safeParse(env.ALERT_EMAIL).success) issues.add("ALERT_EMAIL");
  if (!legalInfo(env))
    issues.add("LEGAL_REVIEW_DATE / LEGAL_BASES / INTERNATIONAL_TRANSFERS");
  for (const k of ["PG_DATA_DIR", "BACKUP_DIR", "BACKUP_COPY_DIR"])
    if (!isAbsolute(env[k] || "") || env[k] === "/") issues.add(k);
  if (
    !Number.isSafeInteger(Number(env.BACKUP_RETENTION_DAYS)) ||
    Number(env.BACKUP_RETENTION_DAYS) < 1
  )
    issues.add("BACKUP_RETENTION_DAYS");
  return [...issues];
}
export function checkStorage(env, exec = execFileSync) {
  const paths = [
    env.PG_DATA_DIR,
    env.BACKUP_DIR,
    env.BACKUP_COPY_DIR,
    env.SECRETS_DIR,
    process.cwd(),
  ].map((p) => realpathSync(p));
  for (const a of paths)
    if (paths.filter((b) => b === a || b.startsWith(a + sep)).length > 1)
      throw Error("Separe volume, cofre, código e cópias.");
  const [pg, local, copy] = paths;
  const run = (cmd, args) => exec(cmd, args, { encoding: "utf8" }).trim();
  const source = run("findmnt", ["-n", "-o", "SOURCE", "-T", pg]);
  if (
    !source.startsWith("/dev/") ||
    !run("lsblk", ["-snro", "TYPE", source]).split(/\s+/).includes("crypt")
  )
    throw Error("Volume PostgreSQL criptografado não confirmado.");
  if (
    statSync(local).dev === statSync(copy).dev ||
    statSync(pg).dev === statSync(copy).dev
  )
    throw Error("Cópia externa indisponível.");
  run("mountpoint", ["-q", copy]);
}
export function apiSettings(env) {
  const keys = [
    "APP_URL",
    "NODE_ENV",
    "PORT",
    "GOOGLE_CLIENT_ID",
    "TOTP_KEY",
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USER",
    "SMTP_PASS",
    "BREVO_SMTP_KEY",
    "MAIL_FROM",
    "DATA_CONTROLLER",
    "PRIVACY_EMAIL",
    "LEGAL_REVIEW_DATE",
    "LEGAL_BASES",
    "INTERNATIONAL_TRANSFERS",
    "BACKUP_RETENTION_DAYS",
  ];
  return {
    ...Object.fromEntries(keys.map((k) => [k, env[k]])),
    DATABASE_URL:
      "postgresql://newroots_app:" +
      env.RUNTIME_PASSWORD +
      "@127.0.0.1:5433/newroots",
  };
}
