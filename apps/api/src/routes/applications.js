import { Router } from "express";
import { z } from "zod";
import { db } from "../db/db.js";
import { statusOptions } from "@newroots/contracts";

export const applications = Router();
const label = z.string().trim().min(1).max(160);
const location = z.strictObject({
  city: label,
  neighborhood: label.or(z.literal("")).optional(),
  region: label.or(z.literal("")).optional(),
  groupId: z.uuid().nullable().optional(),
});
const draft = location.extend({
  role: label,
  company: label,
  url: z
    .url({ protocol: /^https?$/ })
    .or(z.literal(""))
    .optional(),
  notes: z.string().max(5000).optional(),
  interviewDate: z
    .preprocess(
      (value) => (value === "" ? null : value),
      z.iso
        .datetime({ local: true, precision: -1 })
        .refine((v) => !v.endsWith("Z"))
        .nullable(),
    )
    .optional(),
});
const changes = draft
  .partial()
  .extend({
    status: z.enum(statusOptions).optional(),
    responseState: z.enum(["sim", "nao"]).optional(),
    responseNote: z.string().max(5000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0);

// Only keys from the strict schemas above become column names.
const column = (key) => '"' + key + '"';
const fields = `a.*,u.name AS "ownerName"`;
const visible = `(a."ownerId"=$1 OR EXISTS (SELECT FROM members WHERE user_id=$1 AND group_id=a."groupId"))`;
applications.get("/", async (req, res) => {
  const { scope, ...filters } = location
    .partial()
    .extend({ scope: z.literal("visible").optional() })
    .parse(req.query);
  const params = [req.user.id];
  const conditions = [scope || filters.groupId ? visible : 'a."ownerId"=$1'];
  for (const [key, value] of Object.entries(filters)) {
    params.push(value);
    conditions.push("a." + column(key) + "=$" + params.length);
  }
  const { rows } = await db.query(
    `SELECT ${fields} FROM applications a JOIN users u ON u.id=a."ownerId"
 WHERE ${conditions.join(" AND ")} ORDER BY a."createdAt" DESC`,
    params,
  );
  res.json(rows);
});
function sendOne(res, row) {
  if (!row)
    return res.status(404).json({ error: "Candidatura não encontrada." });
  res.json(row);
}
applications.get("/:id/history", async (req, res) => {
  const { rows } = await db.query(
    `SELECT h.id, h.event_type AS "type", h.previous_status AS "previousStatus",
            h.status, h.recorded_at AS "recordedAt"
       FROM applications a JOIN application_history h ON h.application_id = a.id
      WHERE a.id = $2 AND ${visible}
      ORDER BY h.id DESC`,
    [req.user.id, z.uuid().parse(req.params.id)],
  );
  sendOne(res, rows.length ? rows : null);
});
applications.get("/:id", async (req, res) => {
  const { rows } = await db.query(
    `SELECT ${fields} FROM applications a JOIN users u ON u.id=a."ownerId"
 WHERE ${visible} AND a.id=$2`,
    [req.user.id, z.uuid().parse(req.params.id)],
  );
  sendOne(res, rows[0]);
});
applications.post("/", async (req, res) => {
  const data = draft.parse(req.body);
  const keys = Object.keys(data);
  const { rows } = await db.query(
    `INSERT INTO applications ("ownerId",${keys.map(column)}) VALUES ($1,${keys.map((_, i) => "$" + (i + 2))}) RETURNING *`,
    [req.user.id, ...Object.values(data)],
  );
  res.status(201).json(rows[0]);
});
applications.patch("/:id", async (req, res) => {
  const data = changes.parse(req.body);
  const updates = Object.keys(data).map(
    (key, i) => column(key) + "=$" + (i + 3),
  );
  const { rows } = await db.query(
    `UPDATE applications SET ${updates} WHERE "ownerId"=$1 AND id=$2 RETURNING *`,
    [req.user.id, z.uuid().parse(req.params.id), ...Object.values(data)],
  );
  sendOne(res, rows[0]);
});
applications.delete("/:id", async (req, res) => {
  const { rowCount } = await db.query(
    'DELETE FROM applications WHERE "ownerId"=$1 AND id=$2',
    [req.user.id, z.uuid().parse(req.params.id)],
  );
  if (!rowCount) return sendOne(res);
  res.sendStatus(204);
});
