import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";

export function newLocalEnv() {
  const password = randomBytes(24).toString("hex");
  return `POSTGRES_PASSWORD=${password}
DATABASE_URL=postgresql://newroots:${password}@127.0.0.1:5433/newroots
NODE_ENV=development
PORT=3001
APP_URL=http://localhost:3000

GOOGLE_CLIENT_ID=

# Para Brevo, preencha BREVO_SMTP_KEY, SMTP_USER e MAIL_FROM.
SMTP_HOST=127.0.0.1
SMTP_PORT=1025
BREVO_SMTP_KEY=
SMTP_USER=
SMTP_PASS=
MAIL_FROM=newroots@example.org

TOTP_KEY=${randomBytes(32).toString("hex")}

TOTP_NEXT_KEY=
SMTP_TEST_TO=
DATA_CONTROLLER=
PRIVACY_EMAIL=
ALERT_EMAIL=
BACKUP_KEY_FILE=
BACKUP_DIR=
BACKUP_COPY_DIR=
BACKUP_RETENTION_DAYS=
`;
}

export function initLocal(file) {
  try {
    writeFileSync(file, newLocalEnv(), { flag: "wx", mode: 0o600 });
    return true;
  } catch (error) {
    if (error.code === "EEXIST") return false;
    throw error;
  }
}

export function localPorts(env) {
  const origin = URL.parse(env.APP_URL || "http://localhost:5173");
  const api = Number(env.PORT || 3001);
  if (!Number.isInteger(api) || api < 1 || api > 65535)
    throw Error("PORT inválida.");
  const loopback =
    origin && ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
  const web =
    loopback && origin.protocol === "http:" ? Number(origin.port || 80) : 5173;
  if (web === api || web < 1)
    throw Error("Defina portas diferentes para PORT e APP_URL.");
  return { web, api };
}

export function requireComposeDb(env) {
  const database = URL.parse(env.DATABASE_URL || "");
  if (
    !database ||
    !["postgres:", "postgresql:"].includes(database.protocol) ||
    !["localhost", "127.0.0.1"].includes(database.hostname) ||
    database.port !== "5433" ||
    database.pathname !== "/newroots" ||
    database.username !== "newroots" ||
    database.search ||
    !env.POSTGRES_PASSWORD
  )
    throw Error(
      "O comando local usa o banco do compose.yaml. Para outro banco, use os comandos separados do README.",
    );
  if (decodeURIComponent(database.password) !== env.POSTGRES_PASSWORD)
    throw Error("Confira a senha de DATABASE_URL e POSTGRES_PASSWORD.");
}

export function localPlan(env) {
  requireComposeDb(env);
  const origin = URL.parse(env.APP_URL || "");
  if (
    env.NODE_ENV === "production" ||
    !origin ||
    !["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname) ||
    origin.protocol !== "http:" ||
    origin.href !== origin.origin + "/"
  )
    throw Error(
      "Use APP_URL local com http e NODE_ENV=development para o teste local.",
    );
  const mailpit =
    !env.BREVO_SMTP_KEY &&
    ["localhost", "127.0.0.1"].includes(env.SMTP_HOST) &&
    env.SMTP_PORT === "1025";
  return {
    ...localPorts(env),
    host: origin.hostname.replace(/[\[\]]/g, ""),
    origin: origin.origin,
    mailpit,
  };
}
