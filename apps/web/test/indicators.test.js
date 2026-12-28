import test from "node:test";
import assert from "node:assert/strict";
import { indicators } from "../src/widgets/response-chart/model/indicators.js";

const user = { id: "a", name: "Ana" };
const group = {
  id: "one",
  city: "São Paulo",
  people: [user, { id: "b", name: "Bia" }],
};
const now = new Date(2026, 0, 3, 12);
const job = {
  ownerId: "a",
  groupId: "one",
  city: "sao paulo",
  createdAt: now.toISOString(),
  responseState: "sim",
};
function calculate(changes, options = {}) {
  return indicators({
    user,
    group,
    now,
    days: 0,
    applications: changes.map((change) => ({ ...job, ...change })),
    ...options,
  });
}

test("ranking usa respostas explícitas e taxa ponderada pelas candidaturas", () => {
  const result = calculate([
    { responseState: "nao", status: "Aprovado", responseNote: "nota" },
    { ownerId: "b" },
    { ownerId: "b" },
  ]);
  assert.equal(result.rate, 67);
  assert.equal(result.responses, 2);
  assert.equal(result.ranking[0].person.id, "b");
  assert.equal(result.ranking[1].responses, 0);
});
test("grupo exclui vagas privadas, de outro grupo e de ex-integrantes", () => {
  const jobs = [
    { groupId: null },
    { groupId: "two" },
    { ownerId: "c" },
    { ownerId: "b", responseState: "nao" },
  ];
  assert.equal(calculate(jobs).total, 1);
  assert.equal(calculate(jobs).rate, 0);
  const own = calculate(jobs, { group: null });
  assert.equal(own.total, 2);
  assert.equal(own.rate, 100);
  assert.equal(own.progress, null);
});
test("progresso conta integrantes únicos no destino, incluindo membros sem vagas no denominador", () => {
  const approved = { status: "Aprovado", interviewDate: "2026-01-03T10:00" };
  const result = calculate([
    approved,
    approved,
    { ...approved, city: "Recife", ownerId: "b" },
  ]);
  assert.deepEqual(result.progress, {
    members: 2,
    applied: 1,
    approved: 1,
    interviewed: 1,
    rate: 50,
  });
  assert.equal(
    calculate([approved, { ...approved, ownerId: "b" }]).progress.rate,
    100,
  );
});
for (const days of [7, 30, 90]) {
  test(
    "janela de " +
      days +
      " dias inclui meia-noite local e aplica o período a todos os indicadores",
    () => {
      const first = new Date(2026, 0, 4 - days);
      const result = calculate(
        [
          { createdAt: first.toISOString(), responseState: "nao" },
          {
            createdAt: new Date(first - 1).toISOString(),
            ownerId: "b",
            status: "Aprovado",
          },
          { createdAt: new Date(+now + 1).toISOString() },
        ],
        { days },
      );
      assert.equal(result.total, 1);
      assert.equal(result.rate, 0);
      assert.equal(result.progress.approved, 0);
      assert.equal(result.ranking[1].total, 0);
    },
  );
}
test("período vazio distingue ausência de dados de taxa zero", () => {
  const empty = calculate([{ createdAt: "2024-01-01" }], { days: 30 });
  assert.equal(empty.rate, null);
  assert.equal(empty.progress.rate, 0);
  assert.equal(empty.ranking.length, 2);
});
