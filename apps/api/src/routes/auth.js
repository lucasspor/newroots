import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";
import { db, transaction } from "../db/db.js";

const derive = promisify(scrypt);
const credentials = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).email(),
  password: z.string().min(8).max(128),
});
const digest = (token) => createHash("sha256").update(token).digest("hex");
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
async function issueSession(client, id) {
  const token = randomBytes(32).toString("hex");
  await client.query("DELETE FROM sessions WHERE expires_at<=now()");
  await client.query(
    "INSERT INTO sessions(token_hash,user_id) VALUES ($1,$2)",
    [digest(token), id],
  );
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
  const salt = randomBytes(16).toString("hex");
  const hash = (await passwordKey(password, salt)).toString("hex");
  const { user, token } = await transaction(async (client) => {
    const {
      rows: [user],
    } = await client.query(
      "INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id,name,email,city,destination,photo,notifications",
      [name, email, salt + ":" + hash],
    );
    return { user, token: await issueSession(client, user.id) };
  });
  res.cookie("session", token, cookie).status(201).json(user);
});
auth.post("/login", throttle, async (req, res) => {
  const { email, password } = credentials.parse(req.body);
  const {
    rows: [account],
  } = await db.query("SELECT * FROM users WHERE email=$1", [email]);
  const [salt, hash] = account?.password_hash.split(":") ?? ["unknown", ""];
  const key = await passwordKey(password, salt);
  if (!account || !timingSafeEqual(key, Buffer.from(hash, "hex")))
    return res.status(401).json({ error: "E-mail ou senha incorretos." });
  res
    .cookie("session", await issueSession(db, account.id), cookie)
    .json({
      id: account.id,
      name: account.name,
      email,
      city: account.city,
      destination: account.destination,
      photo: account.photo,
      notifications: account.notifications,
    });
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
    "SELECT id,name,email,city,destination,photo,notifications FROM users JOIN sessions ON user_id=id WHERE token_hash=$1 AND expires_at>now()",
    [digest(req.cookies.session ?? "")],
  );
  if (!user) return res.status(401).json({ error: "Entre para continuar." });
  req.user = user;
  next();
}
auth.get("/me", requireUser, (req, res) => res.json(req.user));

auth.patch("/me", requireUser, async (req, res) => {
  const { name, city, destination, photo, notifications } = z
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
    })
    .parse(req.body);
  const {
    rows: [user],
  } = await db.query(
    "UPDATE users SET name=$1,city=$2,destination=$3,photo=$4,notifications=$5 WHERE id=$6 RETURNING id,name,email,city,destination,photo,notifications",
    [name, city, destination, photo, notifications, req.user.id],
  );
  res.json(user);
});
