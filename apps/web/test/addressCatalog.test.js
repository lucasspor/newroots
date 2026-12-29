import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { createAddressCatalog } from "../src/pages/applications/model/addressCatalog.js";
import { createLocationSearch } from "../src/pages/applications/model/locationSearch.js";

const load = async (id) =>
  JSON.parse(
    gunzipSync(
      await readFile(
        new URL("../public/enderecos/" + id + ".bin", import.meta.url),
      ),
    ),
  );
const sp = {
  city: "São Paulo",
  uf: "SP",
  neighborhood: "Bela Vista",
  address: "",
};

test("sugestões no foco, filtro por cidade, bairro e rua mesmo sem Photon", async () => {
  const reads = [];
  const catalog = createAddressCatalog(async (id) => {
    reads.push(id);
    return load(id);
  });
  const areas = await catalog("neighborhood", { ...sp, neighborhood: "" });
  assert.ok(areas.length > 1 && areas.every((i) => i.city === "São Paulo"));
  const [district] = await catalog("neighborhood", {
    ...sp,
    neighborhood: "bela vis",
  });
  assert.equal(district.neighborhood, "Bela Vista");
  const roads = await catalog("address", sp);
  assert.ok(
    roads.length > 1 && roads.every((i) => i.neighborhood === "Bela Vista"),
  );
  const [street] = await catalog("address", { ...sp, address: "av. paul" });
  assert.equal(street.address, "Avenida Paulista");
  assert.equal(street.precision, "street");
  assert.ok(Math.abs(street.latitude + 23.56) < 0.02);
  assert.equal(reads.length, 2);
  assert.deepEqual(
    await catalog("address", { ...sp, neighborhood: "Batel" }),
    [],
  );
  assert.deepEqual(
    await catalog("address", {
      ...sp,
      neighborhood: "Pinheiros",
      address: "av paulista",
    }),
    [],
  );
});

test("o catálogo acompanha mudanças de cidade, aceita acentos opcionais e siglas", async () => {
  const catalog = createAddressCatalog(load);
  for (const [city, uf, neighborhood, address, expected] of [
    ["Curitiba", "PR", "Batel", "batel", "Avenida do Batel"],
    ["Recife", "PE", "Boa Vista", "r da aur", "Rua da Aurora"],
    ["Rio de Janeiro", "RJ", "Copacabana", "atlantica", "Avenida Atlântica"],
    ["São Paulo", "SP", "Pinheiros", "oscar freire", "Rua Oscar Freire"],
  ]) {
    const hits = await catalog("address", { city, uf, neighborhood, address });
    assert.ok(
      hits.some(
        (item) =>
          item.address === expected &&
          item.neighborhood === neighborhood &&
          item.city === city,
      ),
    );
  }
});

test("a busca externa rejeita ruas de outros bairros e respostas atrasadas", async () => {
  let calls = 0;
  const lookup = createLocationSearch(
    async () => {
      calls++;
      return [
        { ...sp, neighborhood: "Consolação" },
        { ...sp, city: "Curitiba" },
        sp,
      ];
    },
    async () => [],
  );
  const query = { ...sp, address: "Paulista" };
  assert.deepEqual(await lookup.search("address", query, () => false), []);
  assert.equal(calls, 0);
  assert.deepEqual(await lookup.search("address", query), [sp]);
});

test("ao completar o número, usa o ponto confirmado ou conserva a rua selecionada", async () => {
  const selected = {
    ...sp,
    address: "Avenida Paulista, 1578",
    pointPrecision: "street",
    latitude: -23.563,
    longitude: -46.654,
  };
  const catalog = createAddressCatalog(load);
  const offline = createLocationSearch(async () => {
    throw Error("offline");
  }, catalog);
  assert.deepEqual(await offline.resolve(selected), selected);
  const lookup = createLocationSearch(
    async () => [{ ...selected, latitude: -23.5615, precision: "point" }],
    catalog,
  );
  const result = await lookup.resolve(selected);
  assert.equal(result.pointPrecision, "point");
  assert.equal(result.latitude, -23.5615);
});
