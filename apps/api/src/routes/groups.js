import { logActivity } from "../groupActivity.js";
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
    await client.query("INSERT INTO members(group_id,user_id) VALUES($1,$2)", [
      group.id,
      req.user.id,
    ]);
    await logActivity(client, group.id, req.user.id, "created");
    return group;
  });
  res.status(201).json(group);
});
groups.post("/join", async (req, res) => {
  const { inviteCode } = z
    .strictObject({ inviteCode: z.uuid() })
    .parse(req.body);
  const group = await transaction(async (client) => {
    const {
      rows: [group],
    } = await client.query(
      "SELECT id,name,city FROM groups WHERE invite_code=$1 FOR UPDATE",
      [inviteCode],
    );
    if (!group) return null;
    const { rowCount } = await client.query(
      "INSERT INTO members(group_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING",
      [group.id, req.user.id],
    );
    if (rowCount) await logActivity(client, group.id, req.user.id, "joined");
    return group;
  });
  if (!group)
    return res.status(404).json({ error: "Convite inválido ou substituído." });
  res.json(group);
});
groups.get("/", async (req, res) => {
  const { rows } = await db.query(
    `
 SELECT g.id,g.name,g.city,CASE WHEN g.owner_id=$1 THEN 'owner' WHEN me.is_admin THEN 'admin' ELSE 'member' END AS role,
 CASE WHEN g.owner_id=$1 OR me.is_admin THEN g.invite_code END AS "inviteCode",
 count(*)::int AS members,
 json_agg(json_build_object('id',u.id,'name',u.name,'photo',u.photo,'nickname',u.nickname,'tags',u.tags,
 'role',CASE WHEN g.owner_id=u.id THEN 'owner' WHEN m.is_admin THEN 'admin' ELSE 'member' END,'applications',stats.total,'responses',stats.responses)
 ORDER BY stats.responses DESC,u.name) AS people
 FROM groups g JOIN members me ON me.group_id=g.id AND me.user_id=$1 JOIN members m ON m.group_id=g.id JOIN users u ON m.user_id=u.id
 CROSS JOIN LATERAL (
 SELECT count(*) AS total,count(*) FILTER(WHERE "responseState"='sim') AS responses
 FROM applications WHERE "groupId"=g.id AND "ownerId"=u.id
 ) stats
 GROUP BY g.id,me.is_admin ORDER BY g.name`,
    [req.user.id],
  );
  res.json(rows);
});

function editGroup(action) {
  return async (req, res) => {
    const id = z.uuid().parse(req.params.id);
    const actor = req.user.id;
    const result = await transaction(async (client) => {
      const {
        rows: [group],
      } = await client.query(
        "SELECT owner_id,city FROM groups WHERE id=$1 FOR UPDATE",
        [id],
      );
      if (!group) return 404;
      const { rows: members } = await client.query(
        "SELECT user_id,is_admin FROM members WHERE group_id=$1 FOR UPDATE",
        [id],
      );
      const me = members.find((m) => m.user_id === actor);
      if (!me) return 404;
      const owner = group.owner_id === actor;
      const log = (event, target, detail) =>
        logActivity(client, id, actor, event, target, detail);
      return action({
        client,
        id,
        actor,
        group,
        members,
        owner,
        manager: owner || me.is_admin,
        log,
        req,
      });
    });
    const errors = {
      403: "Você não tem permissão para esta ação.",
      404: "Grupo ou membro não encontrado.",
      409: "Os membros mudaram. Confira quem assumirá o grupo antes de sair.",
    };
    if (result) return res.status(result).json({ error: errors[result] });
    res.sendStatus(204);
  };
}
groups.patch(
  "/:id",
  editGroup(async ({ manager, id, group, req, client, log }) => {
    if (!manager) return 403;
    const { city } = z.strictObject({ city: label }).parse(req.body);
    if (city === group.city) return;
    await client.query("UPDATE groups SET city=$1 WHERE id=$2", [city, id]);
    await log("destination", null, city);
  }),
);

groups.patch(
  "/:id/members/:userId",
  editGroup(async ({ owner, id, actor, members, req, client, log }) => {
    if (!owner) return 403;
    const target = z.uuid().parse(req.params.userId);
    const { role } = z
      .strictObject({ role: z.enum(["admin", "member"]) })
      .parse(req.body);
    const person = members.find((m) => m.user_id === target);
    if (!person) return 404;
    if (target === actor) return 403;
    const admin = role === "admin";
    if (person.is_admin === admin) return;
    await client.query(
      "UPDATE members SET is_admin=$1 WHERE group_id=$2 AND user_id=$3",
      [admin, id, target],
    );
    if (!admin) await rotate(client, id);
    await log(admin ? "promoted" : "demoted", target);
  }),
);

async function rotate(client, id) {
  await client.query(
    "UPDATE groups SET invite_code=gen_random_uuid() WHERE id=$1",
    [id],
  );
}
groups.post(
  "/:id/invite",
  editGroup(async ({ manager, id, client, log }) => {
    if (!manager) return 403;
    await rotate(client, id);
    await log("renewed");
  }),
);

async function detach(client, id, target) {
  await client.query(
    'UPDATE applications SET "groupId"=NULL WHERE "groupId"=$1 AND "ownerId"=$2',
    [id, target],
  );
  await client.query("DELETE FROM members WHERE group_id=$1 AND user_id=$2", [
    id,
    target,
  ]);
}

groups.delete(
  "/:id/members/:userId",
  editGroup(async ({ owner, id, actor, members, req, client, log }) => {
    const target = z.uuid().parse(req.params.userId);
    if (!owner || target === actor) return 403;
    if (!members.some((m) => m.user_id === target)) return 404;
    await detach(client, id, target);
    await rotate(client, id);
    await log("removed", target);
  }),
);

groups.post(
  "/:id/leave",
  editGroup(async ({ owner, id, actor, members, req, client, log }) => {
    const { successorId, close } = z
      .strictObject({
        successorId: z.uuid().optional(),
        close: z.boolean().optional(),
      })
      .parse(req.body);
    if (owner && members.length === 1) {
      if (!close) return 409;
      await detach(client, id, actor);
      await client.query("DELETE FROM groups WHERE id=$1", [id]);
      return;
    }
    if (owner) {
      if (
        close ||
        !members.some((m) => m.user_id === successorId && m.user_id !== actor)
      )
        return 409;
      await client.query("UPDATE groups SET owner_id=$1 WHERE id=$2", [
        successorId,
        id,
      ]);
      await log("transferred", successorId);
    }
    await detach(client, id, actor);
    await rotate(client, id);
    await log("left");
  }),
);

groups.get("/:id/activity", async (req, res) => {
  const id = z.uuid().parse(req.params.id);
  const { before } = z
    .strictObject({
      before: z
        .string()
        .regex(/^[0-9]{1,18}$/)
        .optional(),
    })
    .parse(req.query);
  const { rows } = await db.query(
    `
 SELECT e.id,e.event,e.detail,e.recorded_at AS "recordedAt",u.name AS actor,t.name AS target,
 a.id AS "applicationId",a.role,a.company
 FROM members m LEFT JOIN group_activity e ON e.group_id=m.group_id AND ($3::bigint IS NULL OR e.id<$3)
 LEFT JOIN users u ON e.actor_id=u.id LEFT JOIN users t ON e.target_id=t.id
 LEFT JOIN applications a ON a.id=e.application_id AND a."groupId"=m.group_id
 WHERE m.group_id=$1 AND m.user_id=$2 ORDER BY e.id DESC LIMIT 31`,
    [id, req.user.id, before],
  );
  if (!rows.length)
    return res.status(404).json({ error: "Grupo não encontrado." });
  res.json({
    items: rows.filter((r) => r.id).slice(0, 30),
    next: rows.length > 30 ? rows[29].id : null,
  });
});

groups.post("/preview", async (req, res) => {
  const { inviteCode } = z
    .strictObject({ inviteCode: z.uuid() })
    .parse(req.body);
  const {
    rows: [group],
  } = await db.query("SELECT name,city FROM groups WHERE invite_code=$1", [
    inviteCode,
  ]);
  if (!group)
    return res.status(404).json({ error: "Convite inválido ou substituído." });
  res.json(group);
});
