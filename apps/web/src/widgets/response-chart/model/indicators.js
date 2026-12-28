const cityKey = (city) =>
  city.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export const percentage = (count, total) =>
  total ? Math.round((100 * count) / total) : null;

export function indicators({
  applications,
  group,
  user,
  days,
  now = new Date(),
}) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - days + 1);
  const people = group ? group.people : [user];
  const members = new Map(
    people.map((person) => [person.id, { person, total: 0, responses: 0 }]),
  );
  const applied = new Set(),
    interviewed = new Set(),
    approved = new Set();
  let total = 0,
    responses = 0;
  for (const job of applications) {
    if (group ? job.groupId !== group.id : job.ownerId !== user.id) continue;
    const row = members.get(job.ownerId);
    if (!row) continue;
    const created = new Date(job.createdAt);
    if (days && !(created >= start && created <= now)) continue;
    row.total++;
    total++;
    if (job.responseState === "sim") {
      row.responses++;
      responses++;
    }
    if (!group || cityKey(job.city) !== cityKey(group.city)) continue;
    applied.add(job.ownerId);
    if (job.interviewDate || job.status === "Entrevista marcada")
      interviewed.add(job.ownerId);
    if (job.status === "Aprovado") approved.add(job.ownerId);
  }
  return {
    total,
    responses,
    rate: percentage(responses, total),
    ranking: [...members.values()].sort(
      (a, b) =>
        b.responses - a.responses ||
        b.total - a.total ||
        a.person.name.localeCompare(b.person.name, "pt-BR"),
    ),
    progress: group
      ? {
          members: members.size,
          applied: applied.size,
          interviewed: interviewed.size,
          approved: approved.size,
          rate: percentage(approved.size, members.size),
        }
      : null,
  };
}
