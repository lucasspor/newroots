import { randomBytes } from "node:crypto";
import { digest, securityEvent } from "./security.js";
export function generateCodes(count = 5) {
  return Array.from({ length: count }, () =>
    randomBytes(16).toString("hex").match(/.{8}/g).join("-"),
  );
}
export function codeHash(code) {
  return digest("password:" + code.toLowerCase().replace(/[\s-]/g, ""));
}
export async function replaceCodes(client, id, codes) {
  await client.query("UPDATE users SET password_codes=$2 WHERE id=$1", [
    id,
    codes.map(codeHash),
  ]);
  await securityEvent(
    client,
    id,
    "Novos códigos de recuperação de senha gerados",
  );
}
