import { findCity, normalizeLocation } from "../../../shared/lib/cities.js";
import { api } from "../../../shared/api/index.js";

import { createAddressCatalog, streetName } from "./addressCatalog.js";

function exactMatch(items, field, data) {
  const matches = items.filter((item) => {
    if (
      normalizeLocation(item.city) !== normalizeLocation(data.city) ||
      (data.uf && item.uf !== data.uf)
    )
      return false;
    if (field === "neighborhood")
      return (
        normalizeLocation(item.neighborhood) ===
        normalizeLocation(data.neighborhood)
      );
    if (
      data.neighborhood &&
      normalizeLocation(item.neighborhood) !==
        normalizeLocation(data.neighborhood)
    )
      return false;
    return streetName(item.address) === streetName(data.address);
  });
  return matches.length === 1 ? matches[0] : null;
}

// Keep addresses only in the current form. Saving can reuse an in-flight lookup.
export function createLocationSearch(
  request = api,
  catalog = createAddressCatalog(),
) {
  const cache = new Map();
  function remote(field, data) {
    const city = findCity(data.city, data.uf);
    const body = {
      field,
      address: data[field].trim(),
      city: city?.city || data.city.trim(),
      uf: city?.uf || data.uf || "",
      neighborhood: field === "address" ? data.neighborhood.trim() : "",
    };
    const key = JSON.stringify(body);
    if (!cache.has(key)) {
      if (cache.size >= 20) cache.delete(cache.keys().next().value);
      cache.set(
        key,
        request("/applications/locate", "POST", body).catch((error) => {
          cache.delete(key);
          throw error;
        }),
      );
    }
    return cache.get(key);
  }

  async function search(field, data, current = () => true) {
    const city = findCity(data.city, data.uf);
    if (!city) return [];
    const query = data[field]?.trim() || "";
    const local = await catalog(field, data).catch(() => []);
    if (local.length || query.length < 3 || !current()) return local;
    const neighborhood = normalizeLocation(data.neighborhood);
    const items = await remote(field, data);
    return items.filter(
      (item) =>
        item.uf === city.uf &&
        normalizeLocation(item.city) === normalizeLocation(city.city) &&
        (field !== "address" ||
          !neighborhood ||
          normalizeLocation(item.neighborhood) === neighborhood),
    );
  }

  async function resolve(draft, original) {
    const city = findCity(draft.city, draft.uf);
    const data = city ? { ...draft, city: city.city, uf: city.uf } : draft;
    const hasStreet =
      Number.isFinite(data.latitude) && data.pointPrecision === "street";
    if (
      (Number.isFinite(data.latitude) && data.pointPrecision === "point") ||
      (hasStreet && !/[, ]+\d+[a-z]?$/i.test(data.address))
    )
      return data;
    if (
      original &&
      ["address", "neighborhood", "city", "uf"].every(
        (k) => draft[k] === original[k],
      )
    )
      return data;
    if (!city) return data;
    const fields = ["address", "neighborhood"].filter(
      (field) =>
        data[field]?.trim().length > 0 &&
        !(
          field === "neighborhood" &&
          (hasStreet || data.pointPrecision === "neighborhood")
        ),
    );
    if (!fields.length) return data;
    const lookups = fields.map((field) =>
      search(field, data)
        .then((items) => exactMatch(items, field, data))
        .catch(() => null),
    );
    // Prefer the street, but never hold up saving for a slow provider.
    let timer;
    const timeout = new Promise((done) => {
      timer = setTimeout(() => done(null), 1600);
    });
    try {
      for (const lookup of lookups) {
        const match = await Promise.race([lookup, timeout]);
        if (match)
          return {
            ...data,
            neighborhood: data.neighborhood || match.neighborhood,
            latitude: match.latitude,
            longitude: match.longitude,
            pointPrecision: match.precision,
          };
      }
      return data;
    } finally {
      clearTimeout(timer);
    }
  }
  return { search, resolve };
}
