import test from "node:test";
import assert from "node:assert/strict";
import { findCity, suggestCities } from "../src/shared/lib/cities.js";
import { createLocationSearch } from "../src/pages/applications/model/locationSearch.js";
import { mappedJobs } from "../src/widgets/destination-map/model/geography.js";

const draft = {
  city: "sao paulo",
  uf: "",
  neighborhood: "",
  address: "Avenida Paulista 1578",
  latitude: null,
  longitude: null,
  pointPrecision: "point",
};
const item = {
  city: "São Paulo",
  uf: "SP",
  neighborhood: "Bela Vista",
  address: "Av. Paulista, 1578",
  latitude: -23.5615,
  longitude: -46.6559,
  precision: "point",
};

test("busca local com acentos opcionais e cidades homônimas", () => {
  assert.equal(suggestCities("sao pau")[0].label, "São Paulo · SP");
  assert.equal(findCity("Boa Esperança"), undefined);
  assert.equal(findCity("Boa Esperança - MG").uf, "MG");
  assert.equal(findCity("Boa Esperança", "PR").uf, "PR");
  assert.equal(findCity("Recife", "SP"), undefined);
  assert.equal(
    mappedJobs([{ city: "Boa Esperança" }, { city: "Cidade inexistente" }])
      .length,
    0,
  );
  assert.equal(
    mappedJobs([{ city: "recife - pe", neighborhood: "Boa Vista" }])[0]
      .pointPrecision,
    "city",
  );
});

test("salvar reutiliza a sugestão da rua e aceita número e abreviação correspondentes", async () => {
  let calls = 0;
  const lookup = createLocationSearch(async (path, method, body) => {
    calls++;
    assert.equal(body.city, "São Paulo");
    assert.equal(body.uf, "SP");
    return [item, { ...item, address: "Avenida Paulista, 1600" }];
  });
  const pending = lookup.search("address", draft);
  const saved = await lookup.resolve(draft);
  await pending;
  assert.equal(calls, 1);
  assert.equal(saved.latitude, item.latitude);
  assert.equal(saved.longitude, item.longitude);
  assert.equal(saved.uf, "SP");
  assert.equal(saved.city, "São Paulo");
  assert.equal(saved.neighborhood, "Bela Vista");
  assert.equal(saved.address, draft.address);
});

test("não presume o endereço quando o número, o bairro ou a cidade divergem ou há ambiguidade", async () => {
  for (const results of [
    [{ ...item, address: "Av. Paulista, 1600" }],
    [{ ...item, city: "Santos" }],
    [item, item],
    [{ ...item, neighborhood: "Consolação" }],
  ]) {
    const lookup = createLocationSearch(async (_path, _method, body) =>
      body.field === "address" ? results : [],
    );
    const saved = await lookup.resolve({
      ...draft,
      neighborhood: "Bela Vista",
    });
    assert.equal(saved.latitude, null);
    assert.equal(mappedJobs([saved])[0].pointPrecision, "city");
  }
});

test("falha externa preserva o pin municipal e permite tentar de novo", async () => {
  let calls = 0;
  const lookup = createLocationSearch(async () => {
    if (++calls === 1) throw Error("offline");
    return [item];
  });
  const saved = await lookup.resolve(draft);
  assert.equal(mappedJobs([saved])[0].pointPrecision, "city");
  assert.equal((await lookup.resolve(draft)).latitude, item.latitude);
});

test("usa o bairro exato quando a rua não é localizada e preserva o ponto já escolhido", async () => {
  let calls = 0;
  const lookup = createLocationSearch(async (_path, _method, body) => {
    calls++;
    return body.field === "neighborhood"
      ? [{ ...item, precision: "neighborhood", address: "" }]
      : [];
  });
  const saved = await lookup.resolve({ ...draft, neighborhood: "Bela Vista" });
  assert.equal(saved.pointPrecision, "neighborhood");
  assert.equal(saved.latitude, item.latitude);
  const manual = { ...draft, latitude: 0, longitude: 0 };
  assert.equal((await lookup.resolve(manual)).latitude, 0);
  await lookup.resolve(draft, draft);
  await lookup.resolve({ ...draft, address: "" });
  assert.equal(calls, 2);
});
