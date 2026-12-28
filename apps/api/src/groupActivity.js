export async function logActivity(
  client,
  group,
  actor,
  event,
  target = null,
  detail = null,
) {
  await client.query(
    "INSERT INTO group_activity(group_id,actor_id,event,target_id,detail) VALUES($1,$2,$3,$4,$5)",
    [group, actor, event, target, detail],
  );
}
