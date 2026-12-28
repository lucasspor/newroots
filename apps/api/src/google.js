import { googleClientId } from "./authConfig.js";
import { OAuth2Client } from "google-auth-library";
import { randomBytes } from "node:crypto";
import { z } from "zod";
const client = new OAuth2Client();
const options = {
  path: "/api/auth",
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
};
export function googleConfig(req, res) {
  const clientId = googleClientId();
  if (!clientId) return res.json({ clientId: null });
  const nonce = randomBytes(32).toString("hex");
  res
    .cookie("google_nonce", nonce, { ...options, maxAge: 10 * 60 * 1000 })
    .json({ clientId, nonce });
}
export async function googleIdentity(req, res, credential) {
  const audience = googleClientId();
  const nonce = req.cookies.google_nonce;
  res.clearCookie("google_nonce", options);
  if (!audience || !nonce) return null;
  try {
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience,
    });
    const claims = ticket.getPayload();
    if (
      !claims?.sub ||
      claims.nonce !== nonce ||
      claims.email_verified !== true
    )
      return null;
    const email = z.string().email().max(254).parse(claims.email).toLowerCase();
    return {
      sub: claims.sub,
      email,
      name: (claims.name?.trim() || email.split("@")[0]).slice(0, 100),
    };
  } catch {
    return null;
  }
}
