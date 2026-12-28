import { test } from "node:test";
import assert from "node:assert/strict";
import { client, register } from "./helpers.js";

const job = { role: "Dev", company: "Equipe", city: "Curitiba" };
async function setup(name) {
  const owner = client(),
    member = client();
  await register(owner, name + "owner");
  const user = await register(member, name + "member");
  const group = await owner("POST", "/groups", { name, city: job.city }, 201);
  await member("POST", "/groups/join", { inviteCode: group.inviteCode });
  return { owner, member, user, groupId: group.id };
}
const alerts = "/notifications";
const read = (call, id) => call("PATCH", alerts + "/read", { ids: [id] }, 204);
const when = (hours) =>
  new Date(Date.now() + 3600000 * hours).toISOString().slice(0, 16);
const notify = (call, notifications) =>
  call("PATCH", "/auth/me", {
    name: "Pessoa",
    city: "",
    destination: "",
    photo: "",
    notifications,
  });

test("metas pessoais, coletivas, permissões e conquistas persistentes", async () => {
  const { owner, member, user, groupId } = await setup("goals");
  const goal = { metric: "applications", target: 2, groupId };
  await client()("GET", "/goals", undefined, 401);
  await member("PUT", "/goals", goal, 403);
  await owner("PUT", "/goals", { ...goal, target: 0 }, 400);
  await owner("PUT", "/goals", goal, 204);
  await member("PUT", "/goals", { metric: "responses", target: 1 }, 204);
  const privateJob = await member("POST", "/applications", job, 201);
  await member("PATCH", "/applications/" + privateJob.id, {
    responseState: "sim",
  });
  const collective = async () => (await owner("GET", "/goals"))[0];
  assert.equal((await collective()).current, 0);
  assert.equal((await owner("GET", "/goals")).length, 1);
  assert.equal((await member("GET", "/goals")).find((g) => !g.groupId).best, 1);
  const shared = await owner("POST", "/applications", { ...job, groupId }, 201);
  assert.equal((await collective()).best, 0);
  await member("PATCH", "/applications/" + privateJob.id, { groupId });
  const earned = await collective();
  assert.equal(earned.best, 2);
  assert.ok(earned.earnedAt);
  await owner("DELETE", "/applications/" + shared.id, {}, 204);
  assert.equal((await collective()).current, 1);
  assert.equal((await collective()).best, 2);
  await owner(
    "PATCH",
    "/groups/" + groupId + "/members/" + user.id,
    {
      role: "admin",
    },
    204,
  );
  await member("PUT", "/goals", { ...goal, target: 3 }, 204);
  assert.equal((await collective()).earnedAt, earned.earnedAt);
  await member("PUT", "/goals", { ...goal, target: null }, 204);
  assert.equal((await collective()).target, null);
  await member("POST", "/groups/" + groupId + "/leave", {}, 204);
  assert.equal((await member("GET", "/goals")).length, 1);
  assert.equal((await collective()).current, 0);
});
test("metas consideram dados existentes e distinguem entrevista de aprovação", async () => {
  const a = client();
  await register(a, "retro");
  const j = await a(
    "POST",
    "/applications",
    { ...job, interviewDate: when(2) },
    201,
  );
  for (const metric of ["interviews", "approvals"])
    await a("PUT", "/goals", { metric, target: 1 }, 204);
  assert.deepEqual(
    (await a("GET", "/goals")).map((g) => g.best),
    [0, 1],
  );
  await a("PATCH", "/applications/" + j.id, { status: "Aprovado" });
  assert.deepEqual(
    (await a("GET", "/goals")).map((g) => g.best),
    [1, 1],
  );
});
test("avisos respeitam preferências, autoria, leitura, privacidade e saída", async () => {
  const { owner, member, groupId } = await setup("alerts");
  await client()("GET", alerts, undefined, 401);
  await owner("POST", "/applications", { ...job, groupId }, 201);
  await notify(member, true);
  assert.deepEqual(await member("GET", alerts), []);
  const a = await owner("POST", "/applications", { ...job, groupId }, 201);
  const path = "/applications/" + a.id;
  await owner("PATCH", path, { groupId, status: "Em análise" });
  const [n] = await member("GET", alerts);
  assert.equal(n.applicationId, a.id);
  assert.equal((await member("GET", alerts)).length, 1);
  assert.deepEqual(await owner("GET", alerts), []);
  await read(owner, n.id);
  assert.equal((await member("GET", alerts))[0].readAt, null);
  await read(member, n.id);
  assert.ok((await member("GET", alerts))[0].readAt);
  await owner("PATCH", path, { groupId: null });
  assert.deepEqual(await member("GET", alerts), []);
  await owner("PATCH", path, { groupId });
  assert.equal((await member("GET", alerts))[0].readAt, null);
  await notify(member, false);
  assert.deepEqual(await member("GET", alerts), []);
  await member("POST", "/groups/" + groupId + "/leave", {}, 204);
  await notify(member, true);
  assert.deepEqual(await member("GET", alerts), []);
});
test("lembretes privados em 24 horas, reagendamento, fuso local e cancelamento", async () => {
  const { owner, member, groupId } = await setup("agenda");
  await notify(member, true);
  const a = await owner(
    "POST",
    "/applications",
    { ...job, groupId, interviewDate: when(26) },
    201,
  );
  const change = (data) => owner("PATCH", "/applications/" + a.id, data);
  const list = () => owner("GET", alerts);
  assert.deepEqual(await list(), []);
  await change({ interviewDate: when(22) });
  const [first] = await list();
  assert.equal(first.applicationId, a.id);
  assert.deepEqual(
    await owner("GET", alerts + "?zone=America%2FSao_Paulo"),
    [],
  );
  await owner("GET", alerts + "?zone=NotReal", undefined, 400);
  await read(owner, first.id);
  await change({ notes: "Anotação", interviewDate: first.interviewDate });
  assert.ok((await list())[0].readAt);
  await change({ interviewDate: when(3) });
  assert.equal((await list())[0].readAt, null);
  assert.equal((await member("GET", alerts)).length, 1);
  assert.equal((await member("GET", alerts))[0].interviewDate, null);
  await change({ status: "Desisti" });
  assert.deepEqual(await list(), []);
  await change({ status: "Entrevista marcada", interviewDate: when(-1) });
  assert.deepEqual(await list(), []);
  await change({ interviewDate: null });
  assert.deepEqual(await list(), []);
  await owner("DELETE", "/applications/" + a.id, {}, 204);
  assert.deepEqual(await member("GET", alerts), []);
});

test("candidaturas simultâneas de dois membros atingem a meta coletiva uma vez", async () => {
  const { owner, member, groupId } = await setup("parallel");
  await owner(
    "PUT",
    "/goals",
    { groupId, metric: "applications", target: 2 },
    204,
  );
  await Promise.all(
    [owner, member].map((call) =>
      call("POST", "/applications", { ...job, groupId }, 201),
    ),
  );
  const goals = await owner("GET", "/goals");
  assert.equal(goals.length, 1);
  assert.equal(goals[0].best, 2);
  assert.equal(goals[0].current, 2);
});
