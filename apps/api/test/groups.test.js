import { test } from "node:test";
import assert from "node:assert/strict";
import { client, register } from "./helpers.js";
async function fixture(name) {
  const owner = client(),
    member = client(),
    other = client();
  const creator = await register(owner, name + "owner");
  const user = await register(member, name + "member");
  const outsider = await register(other, name + "other");
  const group = await owner("POST", "/groups", { name, city: "Natal" }, 201);
  const path = "/groups/" + group.id;
  const invite = { inviteCode: group.inviteCode };
  await member("POST", "/groups/join", invite);
  return { owner, member, other, creator, user, outsider, group, path, invite };
}
test("convite renovável e permissões para mudar o destino", async () => {
  const { owner, member, other, creator, user, path, invite } =
    await fixture("roles");
  assert.deepEqual(await other("POST", "/groups/preview", invite), {
    name: "roles",
    city: "Natal",
  });
  await member("POST", "/groups/join", invite);
  assert.equal((await owner("GET", path + "/activity")).items.length, 2);
  await other("PATCH", path, { city: "Santos" }, 404);
  await member("PATCH", path, { city: "Santos" }, 403);
  const rolePath = path + "/members/" + user.id;
  await member("PATCH", rolePath, { role: "admin" }, 403);
  await owner("PATCH", rolePath, { role: "admin" }, 204);
  assert.equal((await member("GET", "/groups"))[0].role, "admin");
  await member("DELETE", path + "/members/" + creator.id, {}, 403);
  await member("PATCH", path, { city: "Santos" }, 204);
  assert.equal((await owner("GET", "/groups"))[0].city, "Santos");
  await member("POST", path + "/invite", {}, 204);
  await other("POST", "/groups/join", invite, 404);
  await other("POST", "/groups/preview", invite, 404);
  const old = (await member("GET", "/groups"))[0].inviteCode;
  await owner("PATCH", rolePath, { role: "member" }, 204);
  await other("POST", "/groups/join", { inviteCode: old }, 404);
  await member("POST", path + "/invite", {}, 403);
  assert.equal((await member("GET", "/groups"))[0].inviteCode, null);
  assert.deepEqual(
    (await owner("GET", path + "/activity")).items.map((e) => e.event),
    ["demoted", "renewed", "destination", "promoted", "joined", "created"],
  );
});
test("saída, transferência e encerramento preservam as vagas pessoais", async () => {
  const { owner, member, other, outsider, user, group, path } =
    await fixture("leave");
  const job = {
    role: "Dev",
    company: "Empresa",
    city: "Natal",
    groupId: group.id,
  };
  const a = await owner("POST", "/applications", job, 201);
  const b = await member("POST", "/applications", job, 201);
  await owner("POST", path + "/leave", { close: true }, 409);
  await owner("POST", path + "/leave", { successorId: outsider.id }, 409);
  await owner("POST", path + "/leave", { successorId: user.id }, 204);
  assert.equal((await member("GET", "/groups"))[0].role, "owner");
  assert.equal((await owner("GET", "/applications/" + a.id)).groupId, null);
  await member("GET", "/applications/" + a.id, undefined, 404);
  await owner("GET", path + "/activity", undefined, 404);
  await other("GET", path + "/activity", undefined, 404);
  await member("POST", path + "/leave", {}, 409);
  await member("POST", path + "/leave", { close: true }, 204);
  assert.equal((await member("GET", "/applications/" + b.id)).groupId, null);
  assert.deepEqual(await member("GET", "/groups"), []);
});
test("histórico privado, remoção de membro e saída voluntária", async () => {
  const { owner, member, other, user, group, path, invite } =
    await fixture("history");
  const job = await member(
    "POST",
    "/applications",
    {
      role: "Dev",
      company: "Empresa",
      city: "Natal",
      groupId: group.id,
      notes: "segredo",
    },
    201,
  );
  const app = "/applications/" + job.id;
  await member("PATCH", app, { status: "Em análise" });
  const feed = await owner("GET", path + "/activity");
  assert.equal(feed.items[0].detail, "Em análise");
  assert.equal(feed.items[1].event, "shared");
  assert.ok(!JSON.stringify(feed).includes("segredo"));
  await member("PATCH", app, { groupId: null });
  assert.equal((await owner("GET", path + "/activity")).items.length, 2);
  await member("PATCH", app, { groupId: group.id });
  await owner("DELETE", path + "/members/" + user.id, {}, 204);
  await member("GET", path + "/activity", undefined, 404);
  assert.equal((await member("GET", app)).groupId, null);
  await member("POST", "/groups/join", invite, 404);
  await other("POST", "/groups/join", {
    inviteCode: (await owner("GET", "/groups"))[0].inviteCode,
  });
  await other("POST", path + "/leave", {}, 204);
  for (let i = 0; i < 31; i++)
    await owner("PATCH", path, { city: "Cidade " + i }, 204);
  const page = await owner("GET", path + "/activity");
  assert.equal(page.items.length, 30);
  const after = await owner("GET", path + "/activity?before=" + page.next);
  assert.equal(after.items[0].detail, "Cidade 0");
  assert.equal(after.items[1].event, "left");
  assert.equal(after.next, null);
});
