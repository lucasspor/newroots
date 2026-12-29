import { Router } from "express";
import { z } from "zod";
import { randomBytes, randomInt } from "node:crypto";
import { rateLimit } from "express-rate-limit";
import { db, transaction } from "../db/db.js";
import { mailConfig } from "../authConfig.js";
import { sendVerification } from "../mail.js";
import {
  securityEvent,
  digest,
  keyReady,
  enrollment,
  checkStep,
  secondFactor,
} from "../security.js";

export function accountSecurity(matches) {
  const router = Router();
  const limit = rateLimit({
    windowMs: 600000,
    limit: 10,
    keyGenerator: (req) => req.user.id,
    message: { error: "Aguarde antes de tentar novamente." },
  });
  const password = z.string().min(8).max(128);
  const current = (req) => digest(req.cookies.session);
  const reject = (res) =>
    res
      .status(403)
      .json({ error: "Senha ou código inválido, vencido ou já usado." });
  router.get("/security", async (req, res) => {
    const { rows: sessions } = await db.query(
      `SELECT session_id AS id,started_at AS "startedAt",expires_at AS "expiresAt",token_hash=$2 AS current FROM sessions WHERE user_id=$1 AND expires_at>now() ORDER BY started_at DESC`,
      [req.user.id, current(req)],
    );
    const { rows: events } = await db.query(
      `SELECT event, occurred_at AS date FROM security_events WHERE user_id=$1 ORDER BY id DESC LIMIT 12`,
      [req.user.id],
    );
    res.json({
      sessions,
      events,
      available: keyReady(),
      emailAvailable: !!mailConfig().transport,
    });
  });
  router.delete("/sessions/:id", async (req, res) => {
    const { rowCount } = await db.query(
      "DELETE FROM sessions WHERE user_id=$1 AND session_id=$2 AND token_hash<>$3",
      [req.user.id, z.uuid().parse(req.params.id), current(req)],
    );
    if (!rowCount)
      return res.status(404).json({ error: "Sessão indisponível." });
    await securityEvent(db, req.user.id, "Outra sessão encerrada");
    res.sendStatus(204);
  });
  router.post(
    "/verification",
    rateLimit({
      windowMs: 600000,
      limit: 3,
      keyGenerator: (req) => req.user.id,
      message: { error: "Aguarde antes de solicitar outro código." },
    }),
    async (req, res) => {
      if (req.user.verified) return res.sendStatus(204);
      const code = String(randomInt(100000, 1000000));
      const hash = digest(code);
      await db.query(
        `INSERT INTO challenges(user_id,purpose,value) VALUES($1,'email',$2) ON CONFLICT(user_id,purpose) DO UPDATE SET value=excluded.value,expires_at=excluded.expires_at`,
        [req.user.id, hash],
      );
      try {
        await sendVerification(req.user.email, code);
      } catch {
        await db.query(
          "DELETE FROM challenges WHERE user_id=$1 AND purpose='email' AND value=$2",
          [req.user.id, hash],
        );
        return res.status(503).json({
          error:
            "Não foi possível enviar o código. Confira a configuração de e-mail.",
        });
      }
      res.sendStatus(204);
    },
  );
  router.post("/verification/confirm", limit, async (req, res) => {
    const code = z
      .string()
      .regex(/^\d{6}$/)
      .parse(req.body.code);
    const ok = await transaction(async (c) => {
      const { rowCount } = await c.query(
        "DELETE FROM challenges WHERE user_id=$1 AND purpose='email' AND value=$2 AND expires_at>now()",
        [req.user.id, digest(code)],
      );
      if (!rowCount) return false;
      await c.query("UPDATE users SET verified=true WHERE id=$1", [
        req.user.id,
      ]);
      await securityEvent(c, req.user.id, "E-mail confirmado");
      return true;
    });
    if (!ok) return reject(res);
    res.sendStatus(204);
  });

  router.post("/totp/:action", limit, async (req, res) => {
    const action = z
      .enum(["start", "enable", "disable"])
      .parse(req.params.action);
    const input = z
      .strictObject({ password, code: z.string().max(40).optional() })
      .parse(req.body);
    const id = req.user.id;
    const {
      rows: [user],
    } = await db.query("SELECT password_hash FROM users WHERE id=$1", [id]);
    if (
      !user?.password_hash ||
      !(await matches(input.password, user.password_hash))
    )
      return reject(res);
    const result = await transaction(async (c) => {
      const {
        rows: [account],
      } = await c.query(
        "SELECT totp_secret FROM users WHERE id=$1 AND password_hash=$2 FOR UPDATE",
        [id, user.password_hash],
      );
      if (!account || Boolean(account.totp_secret) !== (action === "disable"))
        return null;
      if (action === "start") {
        if (!keyReady()) return null;
        const { secret, encrypted } = enrollment(id);
        await c.query(
          `INSERT INTO challenges(user_id,purpose,value) VALUES($1,'totp',$2) ON CONFLICT(user_id,purpose) DO UPDATE SET value=excluded.value,expires_at=excluded.expires_at`,
          [id, encrypted],
        );
        return { secret };
      }
      let codes = [];
      if (action === "enable") {
        const {
          rows: [pending],
        } = await c.query(
          "SELECT value FROM challenges WHERE user_id=$1 AND purpose='totp' AND expires_at>now()",
          [id],
        );
        if (!pending) return null;
        const step = checkStep(id, pending.value, input.code);
        if (step === null) return null;
        codes = Array.from({ length: 6 }, () =>
          randomBytes(10).toString("hex"),
        );
        await c.query(
          "UPDATE users SET totp_secret=$2,totp_step=$3,recovery_codes=$4 WHERE id=$1",
          [id, pending.value, step, codes.map(digest)],
        );
      } else {
        if (!(await secondFactor(c, id, input.code))) return null;
        await c.query(
          "UPDATE users SET totp_secret=NULL,totp_step=NULL,recovery_codes='{}' WHERE id=$1",
          [id],
        );
      }
      await c.query(
        "DELETE FROM challenges WHERE user_id=$1 AND purpose='totp'",
        [id],
      );
      await c.query(
        "DELETE FROM sessions WHERE user_id=$1 AND token_hash<>$2",
        [id, current(req)],
      );
      await securityEvent(
        c,
        id,
        action === "enable"
          ? "Segundo fator ativado"
          : "Segundo fator desativado",
      );
      return { codes };
    });
    if (!result) return reject(res);
    res.json(result);
  });

  router.get("/export", limit, async (req, res) => {
    const id = req.user.id;
    const rows = async (sql) => (await db.query(sql, [id])).rows;
    const data = {
      profile: req.user,
      applications: await rows('SELECT * FROM applications WHERE "ownerId"=$1'),
      history: await rows(
        'SELECT h.* FROM application_history h JOIN applications a ON a.id=h.application_id WHERE a."ownerId"=$1',
      ),
      groups: await rows(
        "SELECT g.id,g.name,g.city,m.is_admin,g.owner_id=$1 AS owner FROM groups g JOIN members m ON g.id=m.group_id WHERE m.user_id=$1",
      ),
      goals: await rows(
        "SELECT metric,target,best,earned_at FROM goals WHERE user_id=$1",
      ),
      events: await rows(
        "SELECT event,occurred_at FROM security_events WHERE user_id=$1",
      ),
      notifications: await rows(
        "SELECT job_id,created_at,read_at FROM notifications WHERE recipient=$1",
      ),
    };
    await securityEvent(db, id, "Dados exportados");
    res.attachment("newroots.json").json(data);
  });
  return router;
}
