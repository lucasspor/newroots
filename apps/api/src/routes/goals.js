import { Router } from "express";
import { z } from "zod";
import { goalMetrics } from "@newroots/contracts";
import { db, transaction } from "../db/db.js";

export const goals = Router();

goals.get("/", async (req, res) => {
  const { rows } = await db.query(
    `SELECT id,group_id AS "groupId",metric,target,best,earned_at AS "earnedAt",
 goal_count(user_id,group_id,metric) AS current FROM goals
 WHERE (user_id=$1 OR group_id IN (SELECT group_id FROM members WHERE user_id=$1))
 AND (target IS NOT NULL OR best>0) ORDER BY metric`,
    [req.user.id],
  );
  res.json(rows);
});

goals.put("/", async (req, res) => {
  const { groupId, metric, target } = z
    .strictObject({
      groupId: z.uuid().nullable().default(null),
      metric: z.enum(Object.keys(goalMetrics)),
      target: z.number().int().min(1).max(10000).nullable(),
    })
    .parse(req.body);
  const user = req.user.id;
  const saved = await transaction(async (client) => {
    if (groupId) {
      const { rowCount } = await client.query(
        `SELECT g.id FROM groups g JOIN members m ON m.group_id=g.id
 WHERE g.id=$1 AND m.user_id=$2 AND (g.owner_id=$2 OR m.is_admin) FOR UPDATE OF g,m`,
        [groupId, user],
      );
      if (!rowCount) return false;
    }
    const person = groupId ? null : user;
    await client.query(
      `INSERT INTO goals(user_id,group_id,metric,target) VALUES($1,$2,$3,$4)
 ON CONFLICT (user_id,group_id,metric) DO UPDATE SET target=excluded.target`,
      [person, groupId, metric, target],
    );
    await client.query("SELECT unlock_goals($1,$2,$3)", [
      person,
      groupId,
      metric,
    ]);
    return true;
  });
  if (!saved)
    return res.status(403).json({
      error:
        "Apenas responsáveis e administradores podem definir metas do grupo.",
    });
  res.sendStatus(204);
});
