import express from "express";
import cookieParser from "cookie-parser";
import { ZodError } from "zod";
import { db } from "./db/db.js";
import { auth, requireUser } from "./routes/auth.js";
import { groups } from "./routes/groups.js";
import { applications } from "./routes/applications.js";
import { goals } from "./routes/goals.js";
import { notifications } from "./routes/notifications.js";

export const app = express();
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (
    !["GET", "HEAD"].includes(req.method) &&
    (!req.get("content-type")?.match(/^application\/json(?:;|$)/i) ||
      req.get("sec-fetch-site") === "cross-site")
  )
    return res.status(415).json({ error: "Envie JSON da mesma origem." });
  next();
});
app.use(express.json({ limit: "64kb" }), cookieParser());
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
    return res
      .status(400)
      .json({
        error: "Dados inválidos.",
        fields: err.issues.map((i) => i.path.join(".")),
      });
  if (err.code === "23505")
    return res.status(409).json({ error: "Cadastro já existente." });
  if (err.code === "23503")
    return res.status(403).json({ error: "Grupo indisponível." });
  if (err.status >= 400 && err.status < 500)
    return res.status(err.status).json({ error: "Requisição inválida." });
  console.error(err.code ?? err.name);
  res.status(500).json({ error: "Erro interno." });
});
