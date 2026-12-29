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
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(id));
  const data = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return {
    secret,
    encrypted: Buffer.concat([iv, cipher.getAuthTag(), data]).toString(
      "base64",
    ),
  };
}
export function checkStep(id, encrypted, code) {
  if (!/^\d{6}$/.test(code)) return null;
  const buffer = Buffer.from(encrypted, "base64");
  const cipher = createDecipheriv("aes-256-gcm", key(), buffer.subarray(0, 12));
  cipher.setAuthTag(buffer.subarray(12, 28));
  cipher.setAAD(Buffer.from(id));
  const secret = Buffer.concat([
    cipher.update(buffer.subarray(28)),
    cipher.final(),
  ]).toString();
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
