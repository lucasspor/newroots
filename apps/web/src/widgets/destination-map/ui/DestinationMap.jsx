import React, { useState } from "react";

const mapLocations = {
  Curitiba: [-25.43, -49.27],
  "São Paulo": [-23.55, -46.63],
  Florianópolis: [-27.59, -48.55],
};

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

function tileAddress(latitude, longitude, zoom) {
  const scale = 2 ** zoom;
  return {
    x: ((longitude + 180) / 360) * scale,
    y:
      ((1 - Math.asinh(Math.tan((latitude * Math.PI) / 180)) / Math.PI) / 2) *
      scale,
  };
}

export function DestinationMap({
  applications,
  navigate,
  profilePhoto,
  userId,
  destination,
}) {
  const [city, setCity] = useState(
    destination || applications[0]?.city || "Curitiba",
  );
  const zoom = city === "São Paulo" ? 12 : 13;
  const supported = Object.hasOwn(mapLocations, city);
  const centerTile = supported
    ? tileAddress(...mapLocations[city], zoom)
    : null;
  const tiles = !supported
    ? []
    : Array.from({ length: 9 }, (_, index) => {
        const x = Math.floor(centerTile.x) - 1 + (index % 3);
        const y = Math.floor(centerTile.y) - 1 + Math.floor(index / 3);
        return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${zoom}/${y}/${x}`;
      });
  const [region, setRegion] = useState("");
  const [district, setDistrict] = useState("");
  const local = applications.filter(
    (application) => application.city?.toLowerCase() === city.toLowerCase(),
  );
  const regional = local.filter((a) => !region || a.region === region);
  const cityApplications = regional.filter(
    (a) => !district || a.neighborhood === district,
  );
  const regions = [...new Set(local.map((a) => a.region).filter(Boolean))];
  const districts = [
    ...new Set(regional.map((a) => a.neighborhood).filter(Boolean)),
  ];
  const unmapped = cityApplications.filter(
    (a) =>
      !supported || !Array.isArray(neighborhoodCenters[city]?.[a.neighborhood]),
  ).length;
  const neighborhoods = [
    ...new Set(
      cityApplications
        .map((application) => application.neighborhood)
        .filter(Boolean),
    ),
  ]
    .map((name) => ({
      name,
      count: cityApplications.filter(
        (application) => application.neighborhood === name,
      ).length,
    }))
    .sort((first, second) => second.count - first.count);

  return (
    <section className="dash-card location-card">
      <div className="card-heading">
        <div>
          <span className="section-kicker">SEU DESTINO</span>
          <h2>Mapa de candidaturas</h2>
        </div>
        <label className="city-select">
          <span className="sr-only">Filtrar por cidade</span>
          <select
            value={city}
            onChange={(event) => {
              setCity(event.target.value);
              setRegion("");
              setDistrict("");
            }}
          >
            {[
              ...new Set(
                [
                  ...Object.keys(mapLocations),
                  destination,
                  ...applications.map((a) => a.city),
                ].filter(Boolean),
              ),
            ].map((location) => (
              <option key={location}>{location}</option>
            ))}
          </select>
          <span>⌄</span>
        </label>
      </div>

      {local.length > 0 && (
        <div className="map-filters">
          <select
            aria-label="Filtrar por região"
            value={region}
            onChange={(e) => {
              setRegion(e.target.value);
              setDistrict("");
            }}
          >
            <option value="">Todas as regiões</option>
            {regions.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          <select
            aria-label="Filtrar por bairro"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
          >
            <option value="">Todos os bairros</option>
            {districts.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </div>
      )}
      {unmapped > 0 && (
        <p className="map-empty">
          Sem coordenadas para {unmapped} de {cityApplications.length}{" "}
          candidaturas. Os totais incluem vagas sem marcador.
        </p>
      )}
      <div className="location-content">
        <div className="map-visual">
          <div
            className="map-raster"
            role="group"
            aria-label={`Mapa de ${city}`}
          >
            {!supported && (
              <p className="empty-state">
                Mapa indisponível para esta cidade. Consulte os totais por
                bairro.
              </p>
            )}
            {tiles.map((tile) => (
              <img src={tile} alt="" key={tile} loading="lazy" />
            ))}
            {cityApplications.map((application) => {
              const coords =
                supported &&
                neighborhoodCenters[city]?.[application.neighborhood];
              if (!Array.isArray(coords)) return null;
              const { x, y } = tileAddress(...coords, zoom);
              const left = (x - Math.floor(centerTile.x) + 1) / 3;
              const top = (y - Math.floor(centerTile.y) + 1) / 3;
              const photo =
                application.ownerPhoto ||
                (application.ownerId === userId ? profilePhoto : null);
              return (
                <button
                  className="application-map-pin"
                  style={{ left: `${left * 100}%`, top: `${top * 100}%` }}
                  key={application.id}
                  type="button"
                  title={`${application.ownerName} · ${application.neighborhood || application.city} · ${application.company}`}
                  onClick={() => navigate(`/candidaturas/${application.id}`)}
                >
                  <span>
                    {photo ? (
                      <img src={photo} alt="" />
                    ) : (
                      application.ownerInitials
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="map-pin-caption">
            {cityApplications.length} candidaturas · por bairro · © Esri, HERE,
            Garmin
          </div>
        </div>
        <div className="region-list">
          <div className="region-title">
            <span>Bairros com candidaturas</span>
            <span>Vagas</span>
          </div>
          {neighborhoods.length ? (
            neighborhoods.map((region, index) => (
              <div className="region-row" key={region.name}>
                <span>
                  <i className={`region-dot dot-${index % 3}`} />
                  {region.name}
                </span>
                <div className="region-meter">
                  <i
                    style={{
                      width: `${(100 * region.count) / cityApplications.length}%`,
                    }}
                  />
                </div>
                <strong>{region.count}</strong>
              </div>
            ))
          ) : (
            <p className="map-empty">
              Nenhum bairro informado para esta seleção.
            </p>
          )}
          <button
            className="map-link"
            type="button"
            onClick={() => navigate("/candidaturas")}
          >
            Ver candidaturas <span>→</span>
          </button>
        </div>
      </div>
    </section>
  );
}
