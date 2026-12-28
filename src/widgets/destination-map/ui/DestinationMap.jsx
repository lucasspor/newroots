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
    y: ((1 - Math.asinh(Math.tan(latitude * Math.PI / 180)) / Math.PI) / 2) * scale,
  };
}

export function DestinationMap({ applications, navigate, profilePhoto }) {
  const [city, setCity] = useState("Curitiba");
  const zoom = city === "São Paulo" ? 12 : 13;
  const centerTile = tileAddress(...mapLocations[city], zoom);
  const tiles = Array.from({ length: 9 }, (_, index) => {
    const x = Math.floor(centerTile.x) - 1 + (index % 3);
    const y = Math.floor(centerTile.y) - 1 + Math.floor(index / 3);
    return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${zoom}/${y}/${x}`;
  });
  const cityApplications = applications.filter(
    (application) => application.city?.toLowerCase() === city.toLowerCase(),
  );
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
            onChange={(event) => setCity(event.target.value)}
          >
            {Object.keys(mapLocations).map((location) => (
              <option key={location}>{location}</option>
            ))}
          </select>
          <span>⌄</span>
        </label>
      </div>
      <div className="location-content">
        <div className="map-visual">
          <div className="map-raster" role="group" aria-label={`Mapa de ${city}`}>
            {tiles.map((tile) => (
              <img src={tile} alt="" key={tile} loading="lazy" />
            ))}
          {cityApplications.map((application) => {
            const coords = neighborhoodCenters[city]?.[application.neighborhood];
            if (!Array.isArray(coords)) return null;
            const { x, y } = tileAddress(...coords, zoom);
            const left = (x - Math.floor(centerTile.x) + 1) / 3;
            const top = (y - Math.floor(centerTile.y) + 1) / 3;
            const photo =
              application.ownerPhoto ||
              (application.ownerName === "Marina Costa" ? profilePhoto : null);
            return (
              <button
                className="application-map-pin"
                style={{ left: `${left * 100}%`, top: `${top * 100}%` }}
                key={application.id}
                type="button"
                title={`${application.ownerName || "Marina Costa"} · ${application.neighborhood || application.city} · ${application.company}`}
                onClick={() => navigate(`/candidaturas/${application.id}`)}
              >
                <span>
                  {photo ? (
                    <img src={photo} alt="" />
                  ) : (
                    application.ownerInitials || "M"
                  )}
                </span>
              </button>
            );
          })}
          </div>
          <div className="map-pin-caption">
            {cityApplications.length} candidaturas · por bairro · ©
            Esri, HERE, Garmin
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
                  <i style={{ width: `${Math.max(8, region.count * 28)}%` }} />
                </div>
                <strong>{region.count}</strong>
              </div>
            ))
          ) : (
            <p className="map-empty">
              Ainda não há candidaturas cadastradas nesta cidade.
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
