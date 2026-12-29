import { transaction } from "./db/db.js";
import { generateCodes, replaceCodes } from "./passwordCodes.js";

export async function migrateAccount(email) {
  return transaction(async (client) => {
    const {
      rows: [user],
    } = await client.query(
      "SELECT id FROM users WHERE email=$1 AND password_hash IS NULL AND google_sub IS NOT NULL FOR UPDATE",
      [email.trim().toLowerCase()],
    );
    if (!user) return null;
    const codes = generateCodes(1);
    await replaceCodes(client, user.id, codes);
    await client.query("DELETE FROM sessions WHERE user_id=$1", [user.id]);
    return codes[0];
  });
}
