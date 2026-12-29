import express from "express";
import cookieParser from "cookie-parser";
import { ZodError } from "zod";
import { db } from "./db/db.js";
import { auth, requireUser } from "./routes/auth.js";
import { groups } from "./routes/groups.js";
import { applications } from "./routes/applications.js";
import { goals } from "./routes/goals.js";
import { notifications } from "./routes/notifications.js";

import { legalInfo, publicContact, appOrigin } from "./authConfig.js";
import { securityHeaders } from "./headers.js";
import { fileURLToPath } from "node:url";
export const app = express();
app.use(securityHeaders);
if (process.env.NODE_ENV === "production") {
  const origin = appOrigin();
  if (!origin) throw Error("Configure APP_URL com HTTPS");
  app.set("trust proxy", "loopback");
  app.use((req, res, next) =>
    req.secure ? next() : res.status(400).json({ error: "HTTPS obrigatório." }),
  );
  const root = fileURLToPath(new URL("../../web/dist/", import.meta.url));
  app.use(express.static(root));
  app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) =>
    res.sendFile("index.html", { root }),
  );
}
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  const origins =
    process.env.NODE_ENV === "production"
      ? [appOrigin()]
      : [req.protocol + "://" + req.get("host"), appOrigin()];
  if (
    !["GET", "HEAD"].includes(req.method) &&
    (!req.get("content-type")?.match(/^application\/json(?:;|$)/i) ||
      ["cross-site", "same-site"].includes(req.get("sec-fetch-site")) ||
      (req.get("origin") && !origins.includes(req.get("origin"))))
  )
    return res.status(415).json({ error: "Envie JSON da mesma origem." });
  next();
});
app.use(express.json({ limit: "64kb" }), cookieParser());
app.get("/api/public/contact", (_req, res) => {
  const legal = legalInfo();
  res.json({ ...publicContact(), ...(legal ? { legal } : {}) });
});
app.get("/api/health", async (req, res) => {
  await db.query("SELECT 1 FROM users LIMIT 0");
  res.json({ status: "ok" });
});
app.use("/api/auth", auth);
app.use("/api/groups", requireUser, groups);
app.use("/api/applications", requireUser, applications);
app.use("/api/goals", requireUser, goals);
app.use("/api/notifications", requireUser, notifications);
app.use((req, res) => res.status(404).json({ error: "Rota não encontrada." }));
app.use((err, req, res, next) => {
  if (err instanceof ZodError)
    return res.status(400).json({
      error: "Dados inválidos.",
      fields: err.issues.map((i) => i.path.join(".")),
    });
  if (err.constraint === "users_nickname_key")
    return res.status(409).json({ error: "Esse nickname já está em uso." });
  if (err.code === "23505")
    return res.status(409).json({ error: "Cadastro já existente." });
  if (err.code === "23503")
    return res.status(403).json({ error: "Grupo indisponível." });
  if (err.status >= 400 && err.status < 500)
    return res.status(err.status).json({ error: "Requisição inválida." });
  console.error(err.code ?? err.name);
  res.status(500).json({ error: "Erro interno." });
});
