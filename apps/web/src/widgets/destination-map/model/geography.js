import { findCity, normalizeLocation } from "../../../shared/lib/cities.js";

const neighborhoodCenters = {
  Curitiba: {
    Batel: [-25.442, -49.291],
    Centro: [-25.431, -49.271],
    "Água Verde": [-25.461, -49.286],
    "Jardim Botânico": [-25.442, -49.241],
  },
  "São Paulo": {
    Pinheiros: [-23.567, -46.69],
    "Vila Mariana": [-23.59, -46.635],
    Centro: [-23.55, -46.633],
  },
  Florianópolis: { Trindade: [-27.59, -48.523], Centro: [-27.596, -48.55] },
};

export function mappedJobs(jobs) {
  return jobs.flatMap((job) => {
    if (Number.isFinite(job.latitude) && Number.isFinite(job.longitude))
      return [
        {
          ...job,
          approximate: Boolean(
            job.pointPrecision && job.pointPrecision !== "point",
          ),
          point: [job.latitude, job.longitude],
        },
      ];
    const city = findCity(job.city, job.uf);
    if (!city) return [];
    const district = Object.entries(neighborhoodCenters[city.city] || {}).find(
      ([name]) =>
        normalizeLocation(name) === normalizeLocation(job.neighborhood),
    );
    return [
      {
        ...job,
        point: district?.[1] || [city.latitude, city.longitude],
        pointPrecision: district ? "neighborhood" : "city",
        approximate: true,
      },
    ];
  });
}

const rad = (n) => (n * Math.PI) / 180;
export function distance([lat, lng], [lat2, lng2]) {
  const a =
    Math.sin(rad(lat2 - lat) / 2) ** 2 +
    Math.cos(rad(lat)) *
      Math.cos(rad(lat2)) *
      Math.sin(rad(lng2 - lng) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function formatDistance(km) {
  return km < 1
    ? Math.round(km * 1000) + " m"
    : km.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " km";
}

// Each participant contributes the same total weight, independent of job count.
export function rankAreas(points) {
  const jobs = points.filter((job) => job.pointPrecision !== "city");
  const counts = new Map(),
    areas = new Map();
  for (const job of jobs) {
    counts.set(job.ownerId, (counts.get(job.ownerId) || 0) + 1);
    const label = [job.neighborhood, job.city, job.uf]
      .filter(Boolean)
      .join(" · ");
    if (!job.neighborhood) continue;
    const points = areas.get(label) || [];
    points.push(job.point);
    areas.set(label, points);
  }
  if (counts.size < 2) return [];
  return Array.from(areas, ([label, points]) => {
    const center = [0, 1].map(
      (i) => points.reduce((sum, p) => sum + p[i], 0) / points.length,
    );
    const mean =
      jobs.reduce(
        (sum, job) =>
          sum + distance(center, job.point) / counts.get(job.ownerId),
        0,
      ) / counts.size;
    return { label, center, mean };
  })
    .sort((a, b) => a.mean - b.mean)
    .slice(0, 3);
}
