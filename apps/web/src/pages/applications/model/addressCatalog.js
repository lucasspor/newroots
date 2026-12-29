import { findCity, normalizeLocation } from "../../../shared/lib/cities.js";

async function readChunk(part) {
  const response = await fetch("/enderecos/" + part + ".bin");
  if (!response.ok) throw Error("Catálogo indisponível");
  const json = response.body.pipeThrough(new DecompressionStream("gzip"));
  return new Response(json).json();
}

export const streetName = (s) =>
  normalizeLocation(s)
    .replace(/^av /, "avenida ")
    .replace(/^r /, "rua ")
    .replace(/^rod /, "rodovia ");

function select(rows, term, normalize) {
  const query = normalize(term);
  if (!query) return rows.slice(0, 12);
  const prefix = [],
    partial = [];
  for (const row of rows) {
    const key = normalize(row[0]);
    if (key === query) prefix.unshift(row);
    else if (key.startsWith(query)) prefix.push(row);
    else if (key.includes(" " + query)) partial.push(row);
  }
  return prefix.concat(partial).slice(0, 12);
}

// One state index plus just the street chunks needed by the current form.
export function createAddressCatalog(read = readChunk) {
  const cache = new Map();
  function load(part) {
    if (!cache.has(part)) {
      if (cache.size >= 5) cache.delete(cache.keys().next().value);
      cache.set(
        part,
        read(part).catch((error) => {
          cache.delete(part);
          throw error;
        }),
      );
    }
    return cache.get(part);
  }

  return async function suggestions(field, data) {
    const city = findCity(data.city, data.uf);
    if (!city) return [];
    const index = await load(city.uf);
    const neighborhoods = index[normalizeLocation(city.city)] || [];
    if (field === "neighborhood") {
      return select(neighborhoods, data.neighborhood, normalizeLocation).map(
        ([name, latitude, longitude]) => ({
          city: city.city,
          uf: city.uf,
          neighborhood: name,
          address: "",
          latitude,
          longitude,
          precision: "neighborhood",
          label: name,
        }),
      );
    }
    const neighborhood = normalizeLocation(data.neighborhood);
    const district = neighborhoods.find(
      (row) => normalizeLocation(row[0]) === neighborhood,
    );
    if (!district) return [];
    const [name, lat, lon, part, offset] = district;
    const streets = (await load(part))[offset];
    return select(streets, data.address, streetName).map(
      ([address, latitude, longitude]) => ({
        city: city.city,
        uf: city.uf,
        neighborhood: name,
        address,
        latitude: latitude ?? lat,
        longitude: longitude ?? lon,
        precision: latitude == null ? "neighborhood" : "street",
        label: address,
      }),
    );
  };
}
