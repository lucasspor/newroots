import { Router } from "express";
import { z } from "zod";
import { db, transaction } from "../db/db.js";
export const groups = Router();
const label = z.string().trim().min(1).max(120);
groups.post("/", async (req, res) => {
  const { name, city } = z
    .strictObject({ name: label, city: label })
    .parse(req.body);
  const group = await transaction(async (client) => {
    const {
      rows: [group],
    } = await client.query(
      'INSERT INTO groups(name,city,owner_id) VALUES($1,$2,$3) RETURNING id,name,city,invite_code AS "inviteCode"',
      [name, city, req.user.id],
    );
    await client.query("INSERT INTO members VALUES($1,$2)", [
      group.id,
      req.user.id,
    ]);
    return group;
  });
  res.status(201).json(group);
});
groups.post("/join", async (req, res) => {
  const { inviteCode } = z
    .strictObject({ inviteCode: z.uuid() })
    .parse(req.body);
  const {
    rows: [group],
  } = await db.query("SELECT id,name,city FROM groups WHERE invite_code=$1", [
    inviteCode,
  ]);
  if (!group) return res.status(404).json({ error: "Convite inválido." });
  await db.query("INSERT INTO members VALUES($1,$2) ON CONFLICT DO NOTHING", [
    group.id,
    req.user.id,
  ]);
  res.json(group);
});
groups.get("/", async (req, res) => {
  const { rows } = await db.query(
    `
 SELECT g.id,g.name,g.city,CASE WHEN g.owner_id=$1 THEN g.invite_code END AS "inviteCode",
 count(*)::int AS members,
 json_agg(json_build_object('id',u.id,'name',u.name,'photo',u.photo,'applications',stats.total,'responses',stats.responses)
 ORDER BY stats.responses DESC,u.name) AS people
 FROM groups g JOIN members m ON m.group_id=g.id JOIN users u ON m.user_id=u.id
 CROSS JOIN LATERAL (
 SELECT count(*) AS total,count(*) FILTER(WHERE "responseState"='sim') AS responses
 FROM applications WHERE "groupId"=g.id AND "ownerId"=u.id
 ) stats
 WHERE EXISTS (SELECT FROM members WHERE group_id=g.id AND user_id=$1)
 GROUP BY g.id ORDER BY g.name`,
    [req.user.id],
  );
  res.json(rows);
});
