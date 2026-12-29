import { states } from "@newroots/contracts";
const normalize = (value = "") =>
  value.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
export async function locate({
  address,
  city,
  uf,
  neighborhood,
  field = "address",
}) {
  const url = new URL("https://photon.komoot.io/api/");
  const parts =
    field === "city"
      ? [address, states[uf]]
      : field === "neighborhood"
        ? [address, city, states[uf]]
        : [address, neighborhood, city, states[uf]];
  url.searchParams.set(
    "q",
    [...new Set(parts.filter(Boolean)), "Brasil"].join(", "),
  );
  url.searchParams.set("limit", "10");
  if (field === "city") url.searchParams.set("layer", "city");
  if (field === "neighborhood") url.searchParams.set("layer", "district");
  const response = await fetch(url, {
    signal: AbortSignal.timeout(8000),
    headers: { "User-Agent": "Newroots/1.0" },
  });
  if (!response.ok) throw Error("Photon indisponível");
  const { features } = await response.json();
  const results = new Map();
  for (const { geometry, properties: p } of features) {
    if (p.countrycode !== "BR" || geometry.type !== "Point") continue;
    const state = Object.keys(states).find(
      (k) => normalize(states[k]) === normalize(p.state),
    );
    const town = field === "city" ? p.name : p.city;
    if (
      !town ||
      !state ||
      (uf && state !== uf) ||
      (field !== "city" && city && normalize(town) !== normalize(city))
    )
      continue;
    const [longitude, latitude] = geometry.coordinates;
    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    )
      continue;
    const district =
      field === "neighborhood"
        ? p.name
        : field === "city"
          ? ""
          : p.district || p.locality || "";
    if (field === "neighborhood" && !district) continue;
    const street =
      field === "address"
        ? [p.street || p.name, p.housenumber].filter(Boolean).join(", ")
        : "";
    if (
      field === "address" &&
      (!street || !["house", "street", "other"].includes(p.type))
    )
      continue;
    const label = [street, district, town, state].filter(Boolean).join(" · ");
    if (!results.has(label))
      results.set(label, {
        label,
        latitude,
        longitude,
        city: town,
        uf: state,
        neighborhood: district,
        address: street,
        precision:
          field === "address"
            ? p.type === "street"
              ? "street"
              : "point"
            : field,
      });
  }
  return [...results.values()].slice(0, 6);
}
