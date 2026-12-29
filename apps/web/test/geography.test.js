import test from "node:test";
import assert from "node:assert/strict";
import {
  distance,
  formatDistance,
  mappedJobs,
  rankAreas,
} from "../src/widgets/destination-map/model/geography.js";

test("distância em linha reta em metros e quilômetros", () => {
  assert.equal(distance([0, 0], [0, 0]), 0);
  assert.equal(formatDistance(distance([0, 0], [0, 1])), "111,2 km");
  assert.equal(formatDistance(distance([0, 0], [0.001, 0])), "111 m");
});

test("prioriza ponto salvo, usa o centro municipal e rejeita UF incompatível", () => {
  const job = { city: "Curitiba", neighborhood: "Batel" };
  const jobs = mappedJobs([
    job,
    { ...job, latitude: 0, longitude: 0 },
    { ...job, uf: "SP" },
    { city: "Recife" },
  ]);
  assert.equal(jobs.length, 3);
  assert.equal(jobs[2].pointPrecision, "city");
  assert.equal(jobs[2].city, "Recife");
  assert.equal(jobs[0].pointPrecision, "neighborhood");
  assert.equal(jobs[0].approximate, true);
  assert.deepEqual(jobs[1].point, [0, 0]);
});

test("cada pessoa tem peso igual no ranking, mesmo com várias candidaturas", () => {
  const west = { ownerId: "a", point: [0, 0], neighborhood: "Oeste" };
  const east = { ownerId: "b", point: [0, 2], neighborhood: "Leste" };
  const center = { ownerId: "c", point: [0, 1], neighborhood: "Centro" };
  assert.deepEqual(rankAreas([west, west]), []);
  const ranked = rankAreas([west, west, west, west, east, center]);
  assert.equal(ranked[0].label, "Centro");
  assert.equal(formatDistance(ranked[0].mean), "74,1 km");
  assert.deepEqual(rankAreas([west, { ...east, pointPrecision: "city" }]), []);
  assert.deepEqual(
    rankAreas([
      west,
      east,
      { ...center, neighborhood: "", region: "Região central" },
    ]).map((a) => a.label),
    ["Oeste", "Leste"],
  );
});

test("marcadores aproximados ficam distintos de um endereço confirmado", () => {
  const points = ["city", "street", "neighborhood", "point"].map(
    (pointPrecision) => ({
      pointPrecision,
      latitude: -23.56,
      longitude: -46.65,
    }),
  );
  assert.deepEqual(
    mappedJobs(points).map((x) => x.approximate),
    [true, true, true, false],
  );
});
