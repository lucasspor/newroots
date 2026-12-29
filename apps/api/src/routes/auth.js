import { accountSecurity } from "./security.js";
import { digest, securityEvent, secondFactor } from "../security.js";
import { deleteAccount } from "../deleteAccount.js";
import { googleConfig, googleIdentity } from "../google.js";
import { recoveryMailer } from "../mail.js";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";
import { db, transaction } from "../db/db.js";

const publicFields =
  'id,name,email,city,destination,photo,notifications,nickname,tags,verified,(totp_secret IS NOT NULL) AS "twoFactor",(password_hash IS NOT NULL) AS "hasPassword"';
const derive = promisify(scrypt);
const credentials = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).email(),
  password: z.string().min(8).max(128),
});

const cookie = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/api",
};
async function passwordKey(password, salt) {
  return derive(password, salt, 64, {
    N: 32768,
    r: 8,
    p: 3,
    maxmem: 64 * 1024 * 1024,
  });
}
async function encodePassword(password) {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + (await passwordKey(password, salt)).toString("hex");
}
async function matches(password, encoded) {
  const [salt, hash] = encoded?.split(":") ?? ["unknown", ""];
  const key = await passwordKey(password, salt);
  return Boolean(encoded) && timingSafeEqual(key, Buffer.from(hash, "hex"));
}
async function setPassword(client, userId, hash) {
  await client.query("UPDATE users SET password_hash=$1 WHERE id=$2", [
    hash,
    userId,
  ]);
  await client.query("DELETE FROM password_resets WHERE user_id=$1", [userId]);
  await client.query("DELETE FROM sessions WHERE user_id=$1", [userId]);
  await client.query("DELETE FROM challenges WHERE user_id=$1", [userId]);
  await securityEvent(client, userId, "Senha alterada e sessões encerradas");
}
async function issueSession(client, id) {
  const token = randomBytes(32).toString("hex");
  await client.query("DELETE FROM sessions WHERE expires_at<=now()");
  await client.query(
    "INSERT INTO sessions(token_hash,user_id) VALUES ($1,$2)",
    [digest(token), id],
  );
  await securityEvent(client, id, "Sessão iniciada");
  return token;
}
export const auth = Router();
const throttle = rateLimit({
  windowMs: 900000,
  limit: 30,
  message: { error: "Tente novamente mais tarde." },
});
auth.post("/register", throttle, async (req, res) => {
  const { name, email, password } = credentials
    .extend({ name: z.string().trim().min(1).max(100) })
    .parse(req.body);
  const hash = await encodePassword(password);
  const { user, token } = await transaction(async (client) => {
    const {
      rows: [user],
    } = await client.query(
      `INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING ${publicFields}`,
      [name, email, hash],
    );
    return { user, token: await issueSession(client, user.id) };
  });
  res.cookie("session", token, cookie).status(201).json(user);
});
auth.post("/login", throttle, async (req, res) => {
  const { email, password, code } = credentials
    .extend({ code: z.string().max(40).optional() })
    .parse(req.body);
  const {
    rows: [account],
  } = await db.query("SELECT * FROM users WHERE email=$1", [email]);
  if (!(await matches(password, account?.password_hash))) {
    if (account)
      await securityEvent(db, account.id, "Tentativa de login sem sucesso");
    return res.status(401).json({ error: "E-mail ou senha incorretos." });
  }
  if (account.totp_secret && !code)
    return res.status(428).json({
      error: "Informe o código do autenticador ou um código de reserva.",
    });
  const session = await transaction(async (client) => {
    const {
      rows: [user],
    } = await client.query(
      `SELECT ${publicFields} FROM users WHERE id=$1 AND password_hash=$2 FOR UPDATE`,
      [account.id, account.password_hash],
    );
    if (user && !(await secondFactor(client, user.id, code))) {
      await securityEvent(client, user.id, "Segundo fator recusado");
      return null;
    }
    if (user) return { user, token: await issueSession(client, user.id) };
  });
  if (!session)
    return res.status(401).json({
      error: "Código inválido ou já utilizado. Aguarde o próximo código.",
    });
  res.cookie("session", session.token, cookie).json(session.user);
});
auth.post("/logout", async (req, res) => {
  await db.query("DELETE FROM sessions WHERE token_hash=$1", [
    digest(req.cookies.session ?? ""),
  ]);
  res.clearCookie("session", cookie).sendStatus(204);
});
export async function requireUser(req, res, next) {
  const {
    rows: [user],
  } = await db.query(
    `SELECT ${publicFields} FROM users JOIN sessions ON user_id=id WHERE token_hash=$1 AND expires_at>now()`,
    [digest(req.cookies.session ?? "")],
  );
  if (!user) return res.status(401).json({ error: "Entre para continuar." });
  req.user = user;
  next();
}
auth.get("/me", requireUser, (req, res) => res.json(req.user));

auth.patch("/me", requireUser, async (req, res) => {
  const { name, city, destination, photo, notifications, nickname, tags } = z
    .strictObject({
      name: z.string().trim().min(2).max(100),
      city: z.string().trim().max(120),
      destination: z.string().trim().max(120),
      photo: z
        .string()
        .max(55000)
        .regex(/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/)
        .or(z.literal("")),
      notifications: z.boolean(),
      nickname: z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^@?[a-z0-9_]{3,24}$|^$/)
        .transform((v) => (v ? "@" + v.replace(/^@/, "") : ""))
        .optional(),
      tags: z
        .array(z.string().trim().min(1).max(40))
        .max(5)
        .refine(
          (tags) =>
            new Set(tags.map((t) => t.toLowerCase())).size === tags.length,
        )
        .optional(),
    })
    .parse(req.body);
  const {
    rows: [user],
  } = await db.query(
    `UPDATE users SET name=$1,city=$2,destination=$3,photo=$4,notifications=$5,nickname=CASE WHEN $7::text IS NULL THEN nickname ELSE nullif($7,'') END,tags=coalesce($8::text[],tags) WHERE id=$6 RETURNING ${publicFields}`,
    [
      name,
      city,
      destination,
      photo,
      notifications,
      req.user.id,
      nickname,
      tags,
    ],
  );
  res.json(user);
});

const accountLimit = rateLimit({
  windowMs: 900000,
  limit: 10,
  keyGenerator: (req) => req.user.id,
  message: { error: "Aguarde 15 minutos para tentar de novo." },
});
auth.patch("/password", requireUser, accountLimit, async (req, res) => {
  const { currentPassword, password, code } = z
    .strictObject({
      currentPassword: credentials.shape.password,
      code: z.string().max(40).optional(),
      password: credentials.shape.password,
    })
    .parse(req.body);
  if (currentPassword === password)
    return res
      .status(400)
      .json({ error: "Escolha uma senha diferente da atual." });
  const changed = await transaction(async (client) => {
    const {
      rows: [user],
    } = await client.query(
      "SELECT password_hash FROM users WHERE id=$1 FOR UPDATE",
      [req.user.id],
    );
    if (!(await matches(currentPassword, user?.password_hash))) return false;
    if (!(await secondFactor(client, req.user.id, code))) return false;
    await setPassword(client, req.user.id, await encodePassword(password));
    return true;
  });
  if (!changed)
    return res.status(403).json({ error: "Senha atual ou código incorreto." });
  res.clearCookie("session", cookie).sendStatus(204);
});

auth.get("/recovery/config", (_req, res) => {
  res.json({ enabled: Boolean(recoveryMailer()) });
});

const recoveryLimit = rateLimit({
  windowMs: 900000,
  limit: 6,
  message: { error: "Aguarde alguns minutos antes de tentar novamente." },
});
auth.post("/forgot-password", recoveryLimit, async (req, res) => {
  const { email } = credentials.pick({ email: true }).parse(req.body);
  const send = recoveryMailer();
  if (!send)
    return res
      .status(503)
      .json({ error: "Envio de e-mail ainda não configurado." });
  const token = randomBytes(32).toString("hex");
  const hash = digest(token);
  const result = await db.query(
    `INSERT INTO password_resets(user_id,token_hash)
 SELECT id,$2 FROM users WHERE email=$1 AND password_hash IS NOT NULL
 ON CONFLICT(user_id) DO UPDATE SET token_hash=excluded.token_hash,expires_at=excluded.expires_at
 WHERE password_resets.expires_at < now()+interval '29 minutes'`,
    [email, hash],
  );
  res.sendStatus(204);
  if (result.rowCount) {
    try {
      await send(email, token);
    } catch {
      console.error("Falha ao enviar recuperação de senha");
      await db
        .query("DELETE FROM password_resets WHERE token_hash=$1", [hash])
        .catch(() => {});
    }
  }
});
auth.post("/reset-password", throttle, async (req, res) => {
  const { token, password } = z
    .strictObject({
      token: z.string().regex(/^[a-f0-9]{64}$/),
      password: credentials.shape.password,
    })
    .parse(req.body);
  const reset = await transaction(async (client) => {
    const {
      rows: [user],
    } = await client.query(
      "SELECT id FROM users JOIN password_resets ON user_id=id WHERE token_hash=$1 AND expires_at>now() FOR UPDATE OF users",
      [digest(token)],
    );
    if (!user) return false;
    const consumed = await client.query(
      "DELETE FROM password_resets WHERE token_hash=$1 AND expires_at>now()",
      [digest(token)],
    );
    if (!consumed.rowCount) return false;
    await setPassword(client, user.id, await encodePassword(password));
    return true;
  });
  if (!reset)
    return res
      .status(400)
      .json({ error: "Link inválido ou vencido. Solicite outro." });
  res.sendStatus(204);
});

auth.get("/google/config", googleConfig);
auth.post("/google", throttle, async (req, res) => {
  const { credential } = z
    .strictObject({ credential: z.string().min(1).max(12000) })
    .parse(req.body);
  const identity = await googleIdentity(req, res, credential);
  if (!identity)
    return res.status(403).json({
      error: "Não foi possível confirmar sua conta Google. Tente novamente.",
    });
  const session = await transaction(async (client) => {
    const {
      rows: [user],
    } = await client.query(
      `
 INSERT INTO users (name,email,google_sub) VALUES ($1,$2,$3)
 ON CONFLICT (google_sub) DO UPDATE SET google_sub=excluded.google_sub
 RETURNING ${publicFields}`,
      [identity.name, identity.email, identity.sub],
    );
    return { user, token: await issueSession(client, user.id) };
  });
  res.cookie("session", session.token, cookie).json(session.user);
});

auth.delete("/me", requireUser, accountLimit, async (req, res) => {
  const { password, credential, transfers, code } = z
    .strictObject({
      confirmation: z.literal("EXCLUIR"),
      code: z.string().max(40).optional(),
      password: credentials.shape.password.optional(),
      credential: z.string().min(1).max(12000).optional(),
      transfers: z.record(z.uuid(), z.uuid()).default({}),
    })
    .parse(req.body);
  const google = credential ? await googleIdentity(req, res, credential) : null;
  const status = await transaction(async (client) => {
    const {
      rows: [user],
    } = await client.query(
      "SELECT id,password_hash,google_sub FROM users WHERE id=$1 FOR UPDATE",
      [req.user.id],
    );
    if (!user) return 401;
    const valid = user.password_hash
      ? password && (await matches(password, user.password_hash))
      : google?.sub === user.google_sub;
    if (!valid || !(await secondFactor(client, user.id, code))) return 403;
    return (await deleteAccount(client, user.id, transfers)) ? 204 : 409;
  });
  if (status === 409)
    return res.status(status).json({
      error: "Escolha um novo responsável para cada grupo compartilhado.",
    });
  if (status !== 204)
    return res
      .status(status)
      .json({ error: "Não foi possível confirmar sua identidade." });
  res.clearCookie("session", cookie).sendStatus(204);
});

auth.use(requireUser, accountSecurity(matches));
