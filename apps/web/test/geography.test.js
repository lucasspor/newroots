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

test("prioriza ponto salvo, distingue estimativa e ignora bairros sem referência", () => {
  const job = { city: "Curitiba", neighborhood: "Batel" };
  const jobs = mappedJobs([
    job,
    { ...job, latitude: 0, longitude: 0 },
    { ...job, uf: "SP" },
    { city: "Recife" },
  ]);
  assert.equal(jobs.length, 2);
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
  assert.equal(
    rankAreas([
      west,
      east,
      { ...center, neighborhood: "", region: "Região central" },
    ])[0].label,
    "Região central",
  );
});
