import { states } from "@newroots/contracts";

const normalize = (value) =>
  value?.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export async function locate({ address, city, uf, neighborhood }) {
  const url = new URL("https://photon.komoot.io/api/");
  url.searchParams.set(
    "q",
    [address, neighborhood, city, states[uf], "Brasil"]
      .filter(Boolean)
      .join(", "),
  );
  url.searchParams.set("limit", "6");
  const response = await fetch(url, {
    signal: AbortSignal.timeout(8000),
    headers: { "User-Agent": "Newroots/1.0" },
  });
  if (!response.ok) throw Error("Photon indisponível");
  const { features } = await response.json();
  return features.flatMap(({ geometry, properties: p }) => {
    if (
      p.countrycode !== "BR" ||
      normalize(p.city) !== normalize(city) ||
      (uf && normalize(p.state) !== normalize(states[uf])) ||
      !["house", "street"].includes(p.type) ||
      geometry.type !== "Point"
    )
      return [];
    const [longitude, latitude] = geometry.coordinates;
    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    )
      return [];
    const label = [p.name, p.street, p.housenumber, p.district, p.city, p.state]
      .filter(Boolean)
      .join(", ");
    return [{ label, latitude, longitude }];
  });
}
