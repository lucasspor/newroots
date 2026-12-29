import { test } from "node:test";
import assert from "node:assert/strict";
import { db, client, register } from "./helpers.js";
test("cadastro, sessão, logout e login", async () => {
  const call = client();
  await call("GET", "/health");
  await call("GET", "/auth/me", undefined, 401);
  const user = await register(call, "ana");
  assert.deepEqual(await call("GET", "/auth/me"), user);
  const profile = {
    name: "Ana Souza",
    city: "Recife",
    destination: "Curitiba",
    notifications: true,
    photo: "",
  };
  await call("PATCH", "/auth/me", profile);
  Object.assign(user, profile);
  assert.equal(user.password_hash, undefined);
  await call("POST", "/auth/logout", {}, 204);
  await call("GET", "/applications", undefined, 401);
  await call("POST", "/auth/login", {
    email: user.email,
    password: "test-only-123",
  });
  assert.deepEqual(await call("GET", "/auth/me"), user);
});
test("convite, visibilidade, filtros, entrevista e respostas", async () => {
  const owner = client(),
    friend = client(),
    other = client();
  await register(owner, "lucas");
  await register(friend, "bia");
  await register(other, "leo");
  const city = "São Paulo";
  const group = await owner("POST", "/groups", { name: "Mudança", city }, 201);
  await friend("POST", "/groups/join", { inviteCode: group.inviteCode });
  const data = {
    city,
    neighborhood: "Moema",
    region: "Sul",
    company: "Exemplo",
    role: "Dev",
  };
  await owner("POST", "/applications", data, 201);
  const shared = { ...data, groupId: group.id };
  await other("POST", "/applications", shared, 403);
  const job = await owner("POST", "/applications", shared, 201);
  assert.equal(job.status, "Candidatura enviada");
  assert.deepEqual(
    (await friend("GET", "/applications?scope=visible")).map((a) => a.id),
    [job.id],
  );
  assert.deepEqual(await other("GET", "/applications?scope=visible"), []);
  const path = "/applications/" + job.id;
  await other("GET", path, undefined, 404);
  await friend("PATCH", path, { status: "Aprovado" }, 404);
  await friend("DELETE", path, {}, 404);
  await owner("PATCH", path, { status: "inexistente" }, 400);
  const interviewDate = "2027-05-13T14:00";
  await owner("PATCH", path, {
    interviewDate,
    responseState: "sim",
    responseNote: "RH",
    status: "Entrevista marcada",
  });
  assert.equal((await friend("GET", path)).interviewDate, null);
  await owner("PATCH", path, { shareInterview: true });
  assert.equal((await friend("GET", path)).interviewDate, interviewDate);
  const filter =
    "/applications?groupId=" +
    group.id +
    "&city=" +
    encodeURIComponent(city) +
    "&region=Sul";
  assert.equal((await friend("GET", filter + "&neighborhood=Moema")).length, 1);
  assert.deepEqual(await friend("GET", filter + "&neighborhood=Centro"), []);
  assert.deepEqual(await other("GET", filter), []);
  const [summary] = await friend("GET", "/groups");
  assert.equal(summary.inviteCode, null);
  assert.equal(summary.people[0].responses, 1);
  assert.equal(summary.people[0].applications, 1);
  await owner("DELETE", path, {}, 204);
  assert.equal((await owner("GET", "/applications")).length, 1);
});
test("troca exige senha atual, preserva perfil e encerra as sessões", async () => {
  const a = client(),
    b = client();
  const user = await register(a, "change");
  const currentPassword = "test-only-123",
    password = "new-password";
  const login = { email: user.email, password: currentPassword };
  await b("POST", "/auth/login", login);
  await a(
    "PATCH",
    "/auth/password",
    { currentPassword: "incorrect", password },
    403,
  );
  await a(
    "PATCH",
    "/auth/password",
    { currentPassword, password: "short" },
    400,
  );
  await a("PATCH", "/auth/password", { currentPassword, password }, 204);
  await b("GET", "/groups", undefined, 401);
  await a("GET", "/auth/me", undefined, 401);
  await a("POST", "/auth/login", login, 401);
  assert.deepEqual(
    await a("POST", "/auth/login", { email: user.email, password }),
    user,
  );
});

test("exclusão remove só dados pessoais e preserva os demais participantes", async () => {
  const owner = client(),
    friend = client(),
    other = client();
  const user = await register(owner, "owner");
  const successor = await register(friend, "successor");
  const outsider = await register(other, "outsider");
  const group = await owner(
    "POST",
    "/groups",
    { name: "Juntos", city: "Natal" },
    201,
  );
  const solo = await owner(
    "POST",
    "/groups",
    { name: "Solo", city: "Natal" },
    201,
  );
  await friend("POST", "/groups/join", { inviteCode: group.inviteCode });
  const job = {
    role: "Dev",
    company: "Newroots",
    city: "Natal",
    groupId: group.id,
  };
  await owner("POST", "/applications", job, 201);
  const kept = await friend("POST", "/applications", job, 201);
  const body = { confirmation: "EXCLUIR", password: "test-only-123" };
  await owner("DELETE", "/auth/me", { ...body, confirmation: "" }, 400);
  await owner("DELETE", "/auth/me", { ...body, password: "incorrect" }, 403);
  await owner("DELETE", "/auth/me", body, 409);
  await owner(
    "DELETE",
    "/auth/me",
    { ...body, transfers: { [group.id]: outsider.id } },
    409,
  );
  assert.equal((await owner("GET", "/groups")).length, 2);
  await owner(
    "DELETE",
    "/auth/me",
    { ...body, transfers: { [group.id]: successor.id } },
    204,
  );
  await owner("GET", "/auth/me", undefined, 401);
  await owner(
    "POST",
    "/auth/login",
    { email: user.email, password: body.password },
    401,
  );
  assert.equal(
    (await db.query("SELECT FROM groups WHERE id=$1", [solo.id])).rowCount,
    0,
  );
  const [updated] = await friend("GET", "/groups");
  assert.equal(updated.members, 1);
  assert.ok(updated.inviteCode && updated.inviteCode !== group.inviteCode);
  assert.deepEqual(
    (await friend("GET", "/applications?groupId=" + group.id)).map((a) => a.id),
    [kept.id],
  );
});

test("histórico de etapas, privacidade, compartilhamento e exclusão", async () => {
  const owner = client(),
    friend = client(),
    guest = client();
  await register(owner, "historico");
  await register(friend, "colega");
  const group = await owner(
    "POST",
    "/groups",
    { name: "Equipe", city: "Recife" },
    201,
  );
  await friend("POST", "/groups/join", { inviteCode: group.inviteCode });
  const job = await owner(
    "POST",
    "/applications",
    {
      role: "Analista",
      company: "Exemplo",
      city: "Recife",
    },
    201,
  );
  const path = "/applications/" + job.id;
  const history = path + "/history";
  const [initial] = await owner("GET", history);
  assert.equal(initial.type, "created");
  assert.equal(initial.recordedAt, job.createdAt);
  assert.equal(initial.status, "Candidatura enviada");
  await guest("GET", history, undefined, 401);
  await friend("GET", history, undefined, 404);
  await owner("PATCH", path, { status: "Em análise", groupId: group.id });
  await owner("PATCH", path, {
    status: "Em análise",
    responseState: "sim",
    notes: "Retorno",
  });
  await owner("PATCH", path, { interviewDate: "2027-05-13T14:00" });
  await friend("PATCH", path, { status: "Aprovado" }, 404);
  await owner("PATCH", path, { status: "Não existe" }, 400);
  await owner("PATCH", path, { status: "Entrevista marcada" });
  const events = await owner("GET", history);
  assert.deepEqual(
    events.map((e) => [e.previousStatus, e.status]),
    [
      ["Em análise", "Entrevista marcada"],
      ["Candidatura enviada", "Em análise"],
      [null, "Candidatura enviada"],
    ],
  );
  assert.ok(events.every((e) => Number.isFinite(Date.parse(e.recordedAt))));
  assert.deepEqual(await friend("GET", history), events);
  await owner("PATCH", path, { groupId: null });
  await friend("GET", history, undefined, 404);
  assert.deepEqual(await owner("GET", history), events);
  await owner("DELETE", path, {}, 204);
  await owner("GET", history, undefined, 404);
  assert.equal(
    (
      await db.query(
        "SELECT FROM application_history WHERE application_id=$1",
        [job.id],
      )
    ).rowCount,
    0,
  );
});
