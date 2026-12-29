import {
  createHash,
  randomBytes,
  createCipheriv,
  createDecipheriv,
} from "node:crypto";
import { TOTP, Secret } from "otpauth";

export const digest = (token) =>
  createHash("sha256").update(token).digest("hex");
export const securityEvent = (client, id, event) =>
  client.query("INSERT INTO security_events(user_id,event) VALUES($1,$2)", [
    id,
    event,
  ]);

export function keyReady() {
  return /^[0-9a-f]{64}$/i.test(process.env.TOTP_KEY || "");
}
function key() {
  if (!keyReady()) throw Error("TOTP_KEY indisponível");
  return Buffer.from(process.env.TOTP_KEY, "hex");
}
export function enrollment(id) {
  const secret = new Secret({ size: 20 }).base32;
  return { secret, encrypted: encryptSecret(id, secret, key()) };
}
function encryptSecret(id, secret, encryptionKey) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey, iv);
  cipher.setAAD(Buffer.from(id));
  const data = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64");
}
function decryptSecret(id, encrypted, decryptionKey) {
  const buffer = Buffer.from(encrypted, "base64");
  const cipher = createDecipheriv(
    "aes-256-gcm",
    decryptionKey,
    buffer.subarray(0, 12),
  );
  cipher.setAuthTag(buffer.subarray(12, 28));
  cipher.setAAD(Buffer.from(id));
  const secret = Buffer.concat([
    cipher.update(buffer.subarray(28)),
    cipher.final(),
  ]).toString();
  return secret;
}

export async function rotateTotp(client, next, apply = false) {
  const current = key();
  if (
    !/^[0-9a-f]{64}$/i.test(next || "") ||
    current.equals(Buffer.from(next, "hex"))
  )
    throw Error("TOTP_NEXT_KEY inválida");
  const replacement = Buffer.from(next, "hex");
  if (apply)
    await client.query("LOCK TABLE users, challenges IN EXCLUSIVE MODE");
  const { rows } = await client.query(
    "SELECT id,totp_secret FROM users WHERE totp_secret IS NOT NULL",
  );
  for (const row of rows) {
    const secret = decryptSecret(row.id, row.totp_secret, current);
    const encrypted = encryptSecret(row.id, secret, replacement);
    if (decryptSecret(row.id, encrypted, replacement) !== secret)
      throw Error("Falha na verificação");
    if (apply)
      await client.query("UPDATE users SET totp_secret=$2 WHERE id=$1", [
        row.id,
        encrypted,
      ]);
  }
  if (apply) await client.query("DELETE FROM challenges WHERE purpose='totp'");
  return rows.length;
}

export function checkStep(id, encrypted, code) {
  if (!/^\d{6}$/.test(code)) return null;
  const secret = decryptSecret(id, encrypted, key());
  const otp = new TOTP({ secret, period: 30, digits: 6, algorithm: "SHA1" });
  const timestamp = Date.now();
  const delta = otp.validate({ token: code, timestamp, window: 1 });
  return delta === null ? null : Math.floor(timestamp / 30000) + delta;
}

export async function secondFactor(client, id, code) {
  const {
    rows: [user],
  } = await client.query(
    "SELECT totp_secret,totp_step,recovery_codes FROM users WHERE id=$1 FOR UPDATE",
    [id],
  );
  if (!user) return false;
  if (!user.totp_secret) return true;
  if (!code) return false;
  const hash = digest(code);
  if (user.recovery_codes.includes(hash)) {
    await client.query(
      "UPDATE users SET recovery_codes=array_remove(recovery_codes,$2) WHERE id=$1",
      [id, hash],
    );
    await securityEvent(client, id, "Código de reserva utilizado");
    return true;
  }
  const step = checkStep(id, user.totp_secret, code);
  if (step === null || step <= Number(user.totp_step)) return false;
  await client.query("UPDATE users SET totp_step=$2 WHERE id=$1", [id, step]);
  return true;
}
export async function purgeExpired(db) {
  await db.query(`DELETE FROM challenges WHERE expires_at<=now();
 DELETE FROM password_resets WHERE expires_at<=now();
 DELETE FROM sessions WHERE expires_at<=now();
 DELETE FROM security_events WHERE occurred_at<now()-interval '90 days';`);
}
