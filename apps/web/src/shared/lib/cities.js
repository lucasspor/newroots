// Source and license: public/municipios-LICENSE.txt
import municipalities from "./municipalities.json" with { type: "json" };

export function normalizeLocation(value) {
  return (value || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const names = new Map();
const cities = municipalities.map(([city, uf, latitude, longitude]) => {
  const key = normalizeLocation(city);
  const item = {
    city,
    uf,
    latitude,
    longitude,
    label: city + " · " + uf,
    precision: "city",
  };
  if (!names.has(key)) names.set(key, []);
  names.get(key).push(item);
  names.set(key + " " + uf.toLowerCase(), [item]);
  return { key: key + " " + uf.toLowerCase(), item };
});

export function findCity(value, uf) {
  const matches = names.get(normalizeLocation(value)) || [];
  if (uf) return matches.find((item) => item.uf === uf.toUpperCase());
  return matches.length === 1 ? matches[0] : undefined;
}

export function suggestCities(value) {
  const prefix = normalizeLocation(value);
  if (!prefix) return [];
  const matches = new Set(names.get(prefix));
  for (const { key, item } of cities) {
    if (matches.size >= 8) break;
    if (key.startsWith(prefix)) matches.add(item);
  }
  return [...matches];
}
