import { Router } from "express";
import { z } from "zod";
import { db } from "../db/db.js";

export const notifications = Router();

function zone(req) {
  const value = z.string().max(100).default("UTC").parse(req.query.zone);
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      timeZone: value,
    }).resolvedOptions().timeZone;
  } catch {
    return null;
  }
}
// The application stores interviews as local wall time, like datetime-local.
const visible = `FROM notifications n JOIN applications a ON a.id=n.job_id
 JOIN users author ON author.id=a."ownerId"
 LEFT JOIN groups g ON g.id=n.group_id
 WHERE n.recipient=$1 AND (
 (n.group_id IS NOT NULL AND $2 AND a."groupId"=n.group_id)
 OR (n.group_id IS NULL AND a."ownerId"=$1 AND a."interviewDate" AT TIME ZONE $3 > now()
 AND a."interviewDate" AT TIME ZONE $3 <= now()+interval '24 hours'))`;

notifications.use((req, res, next) => {
  const tz = zone(req);
  if (!tz || tz.startsWith("+") || tz.startsWith("-"))
    return res.status(400).json({ error: "Fuso horário inválido." });
  res.locals.params = [req.user.id, req.user.notifications, tz];
  next();
});
notifications.get("/", async (req, res) => {
  const { rows } = await db.query(
    `SELECT n.id,n.job_id AS "applicationId",n.read_at AS "readAt",
 n.created_at AS "createdAt",g.name AS "groupName",author.name AS "ownerName",a.role,a.company,
 CASE WHEN n.group_id IS NULL THEN a."interviewDate" END AS "interviewDate"
 ${visible} ORDER BY n.read_at IS NOT NULL,n.group_id IS NOT NULL,"interviewDate",n.created_at DESC`,
    res.locals.params,
  );
  res.json(rows);
});
notifications.patch("/read", async (req, res) => {
  const { ids } = z
    .strictObject({ ids: z.array(z.uuid()).min(1).max(100) })
    .parse(req.body);
  await db.query(
    `UPDATE notifications SET read_at=now() WHERE read_at IS NULL
 AND id IN (SELECT n.id ${visible} AND n.id=ANY($4::uuid[]))`,
    [...res.locals.params, ids],
  );
  res.sendStatus(204);
});
