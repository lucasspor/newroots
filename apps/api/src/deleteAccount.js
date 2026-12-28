import { logActivity } from "./groupActivity.js";
// Lock owned groups before checking membership so a concurrent join cannot be lost.
export async function deleteAccount(client, id, transfers) {
  const { rows: groups } = await client.query(
    "SELECT id FROM groups WHERE owner_id=$1 ORDER BY id FOR UPDATE",
    [id],
  );
  const plan = [];
  for (const group of groups) {
    const { rows: members } = await client.query(
      "SELECT user_id FROM members WHERE group_id=$1 AND user_id<>$2 FOR UPDATE",
      [group.id, id],
    );
    const next = transfers[group.id];
    if (members.length && !members.some((m) => m.user_id === next))
      return false;
    plan.push({ groupId: group.id, next: members.length ? next : null });
  }
  await client.query('DELETE FROM applications WHERE "ownerId"=$1', [id]);
  for (const { groupId, next } of plan) {
    if (next) {
      await client.query(
        "UPDATE groups SET owner_id=$1,invite_code=gen_random_uuid() WHERE id=$2",
        [next, groupId],
      );
      await logActivity(client, groupId, id, "transferred", next);
    } else await client.query("DELETE FROM groups WHERE id=$1", [groupId]);
  }
  await client.query(
    "INSERT INTO group_activity(group_id,event) SELECT group_id,'left' FROM members WHERE user_id=$1",
    [id],
  );
  await client.query("DELETE FROM users WHERE id=$1", [id]);
  return true;
}
