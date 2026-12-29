import test from "node:test";
import assert from "node:assert/strict";
import { client, register } from "./helpers.js";

const address = {
  city: "São Paulo",
  uf: "SP",
  address: "Avenida Paulista 1578",
};
const point = { latitude: -23.5615, longitude: -46.656 };

test("UF, coordenadas e atualização de endereço", async () => {
  const a = client(),
    b = client();
  await register(a, "local");
  await register(b, "outro");
  const draft = { role: "Dev", company: "Teste", ...address, ...point };
  for (const invalid of [
    { uf: "ZZ" },
    { longitude: null },
    { latitude: 91 },
    { longitude: -181 },
  ])
    await a("POST", "/applications", { ...draft, ...invalid }, 400);
  const job = await a("POST", "/applications", draft, 201);
  const path = "/applications/" + job.id;
  assert.equal(
    (await a("GET", "/applications?uf=SP&city=S%C3%A3o%20Paulo"))[0].latitude,
    point.latitude,
  );
  assert.deepEqual(await a("GET", "/applications?uf=RJ"), []);
  assert.deepEqual(await b("GET", "/applications?scope=visible&uf=SP"), []);
  await b("PATCH", path, point, 404);
  await a("PATCH", path, { latitude: 1 }, 400);
  assert.equal((await a("PATCH", path, address)).longitude, point.longitude);
  assert.equal(
    (await a("PATCH", path, { address: "Outra rua" })).longitude,
    null,
  );
  assert.equal((await a("PATCH", path, point)).latitude, point.latitude);
  assert.equal((await a("PATCH", path, { uf: "RJ" })).latitude, null);
});
test("busca autenticada, restrita à cidade e com tratamento de falha", async (t) => {
  const a = client(),
    path = "/applications/locate";
  await a("POST", path, address, 401);
  await register(a, "busca");
  await a("POST", path, { ...address, address: "" }, 400);
  const real = fetch;
  let failed = false;
  t.mock.method(globalThis, "fetch", (url, opts) => {
    if (url.hostname !== "photon.komoot.io") return real(url, opts);
    if (failed) throw Error();
    const features = ["Sao Paulo", "Curitiba"].map((city) => ({
      properties: {
        city,
        state: "São Paulo",
        countrycode: "BR",
        type: "street",
        name: "Paulista",
      },
      geometry: {
        type: "Point",
        coordinates: [point.longitude, point.latitude],
      },
    }));
    return Response.json({ features });
  });
  const results = await a("POST", path, address);
  assert.equal(results.length, 1);
  assert.equal(results[0].longitude, point.longitude);
  failed = true;
  await a("POST", path, address, 503);
});

test("sugestões de cidade, bairro e rua completam os campos e preservam a precisão", async (t) => {
  const a = client();
  await register(a, "sugestao");
  const real = fetch;
  t.mock.method(globalThis, "fetch", (url, opts) => {
    if (url.hostname !== "photon.komoot.io") return real(url, opts);
    const type = url.searchParams.get("layer") || "street";
    const feature = {
      geometry: { type: "Point", coordinates: [-49.29, -25.44] },
      properties: {
        name: { city: "Curitiba", district: "Batel", street: "Rua Teste" }[
          type
        ],
        type,
        district: "Batel",
        city: "Curitiba",
        state: "Paraná",
        countrycode: "BR",
      },
    };
    return Response.json({ features: [feature, feature] });
  });
  for (const field of ["city", "neighborhood", "address"]) {
    const matches = await a("POST", "/applications/locate", {
      field,
      address: "Cur",
    });
    assert.equal(matches.length, 1);
    const hit = matches[0];
    assert.equal(hit.uf, "PR");
    assert.equal(hit.city, "Curitiba");
    if (field !== "city") assert.equal(hit.neighborhood, "Batel");
    assert.equal(hit.precision, field === "address" ? "street" : field);
    const job = await a(
      "POST",
      "/applications",
      {
        role: "Dev",
        company: "Exemplo",
        city: hit.city,
        latitude: hit.latitude,
        longitude: hit.longitude,
        pointPrecision: hit.precision,
      },
      201,
    );
    assert.equal(
      (await a("GET", "/applications/" + job.id)).pointPrecision,
      hit.precision,
    );
  }
});
