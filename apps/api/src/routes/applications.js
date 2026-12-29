import { Router } from "express";
import { z } from "zod";
import { db } from "../db/db.js";
import { rateLimit } from "express-rate-limit";
import { locate } from "../geocode.js";
import { states, statusOptions } from "@newroots/contracts";

export const applications = Router();
const label = z.string().trim().min(1).max(160);
const location = z.strictObject({
  city: label,
  uf: z.enum(Object.keys(states)).or(z.literal("")).optional(),
  neighborhood: label.or(z.literal("")).optional(),
  region: label.or(z.literal("")).optional(),
  groupId: z.uuid().nullable().optional(),
});
const draft = location.extend({
  shareAddress: z.boolean().optional(),
  shareInterview: z.boolean().optional(),
  shareNotes: z.boolean().optional(),
  address: z.string().trim().max(200).optional(),
  pointPrecision: z
    .enum(["city", "neighborhood", "street", "point"])
    .optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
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
const paired = ({ latitude, longitude }) =>
  (latitude === undefined) === (longitude === undefined) &&
  (latitude === null) === (longitude === null);
const changes = draft
  .partial()
  .extend({
    status: z.enum(statusOptions).optional(),
    responseState: z.enum(["sim", "nao"]).optional(),
    responseNote: z.string().max(5000).optional(),
  })
  .refine(paired)
  .refine((data) => Object.keys(data).length > 0);

// Only keys from the strict schemas above become column names.
const column = (key) => '"' + key + '"';
const fields = `a.id,a."ownerId",a."groupId",a.company,a.role,a.city,a.uf,a.region,a.neighborhood,
 a.status,a.url,a."createdAt",a."responseState",a."shareNotes",a."shareAddress",a."shareInterview",u.name AS "ownerName",
 CASE WHEN a."ownerId"=$1 OR a."shareNotes" THEN a.notes ELSE '' END AS notes,
 CASE WHEN a."ownerId"=$1 OR a."shareNotes" THEN a."responseNote" ELSE '' END AS "responseNote",
 CASE WHEN a."ownerId"=$1 OR a."shareAddress" THEN a.address ELSE '' END AS address,
 CASE WHEN a."ownerId"=$1 OR a."shareAddress" THEN a."pointPrecision" END AS "pointPrecision",
 CASE WHEN a."ownerId"=$1 OR a."shareAddress" THEN a.latitude END AS latitude,
 CASE WHEN a."ownerId"=$1 OR a."shareAddress" THEN a.longitude END AS longitude,
 CASE WHEN a."ownerId"=$1 OR a."shareInterview" THEN a."interviewDate" END AS "interviewDate"`;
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
applications.post(
  "/locate",
  rateLimit({
    windowMs: 60000,
    limit: 40,
    keyGenerator: (req) => req.user.id,
    message: { error: "Aguarde um minuto para buscar novamente." },
  }),
  async (req, res) => {
    const input = location
      .omit({ groupId: true, region: true })
      .extend({
        city: z.string().trim().max(160).optional(),
        field: z.enum(["city", "neighborhood", "address"]).optional(),
        address: z.string().trim().min(3).max(200),
      })
      .parse(req.body);
    try {
      res.json(await locate(input));
    } catch {
      res.status(503).json({
        error: "Busca indisponível. Tente novamente ou informe as coordenadas.",
      });
    }
  },
);
applications.post("/", async (req, res) => {
  const data = draft.refine(paired).parse(req.body);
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
  if (data.latitude === undefined) {
    const changed = Object.keys(data).flatMap((key, i) =>
      ["city", "uf", "neighborhood", "address"].includes(key)
        ? [column(key) + " IS DISTINCT FROM $" + (i + 3)]
        : [],
    );
    if (changed.length)
      for (const field of ["latitude", "longitude"])
        updates.push(
          field +
            "=CASE WHEN " +
            changed.join(" OR ") +
            " THEN NULL ELSE " +
            field +
            " END",
        );
  }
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
