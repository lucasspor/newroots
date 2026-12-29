import React, { useState } from "react";
const JobMap = React.lazy(() => import("./JobMap.jsx"));
import {
  mappedJobs,
  rankAreas,
  distance,
  formatDistance,
} from "../model/geography.js";

function Comparison({ jobs }) {
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const a = jobs.find((j) => j.id === first) || jobs[0];
  const b =
    jobs.find((j) => j.id === second && j !== a) || jobs.find((j) => j !== a);
  if (!b) return null;
  function options(list) {
    return list.map((job) => (
      <option key={job.id} value={job.id}>
        {[
          job.company,
          job.role,
          job.ownerName,
          job.neighborhood || job.city,
        ].join(" · ")}
      </option>
    ));
  }
  return (
    <div className="geo-summary">
      <strong>Distância entre vagas</strong>
      <div className="map-filters">
        <select
          aria-label="Primeira vaga"
          value={a.id}
          onChange={(e) => setFirst(e.target.value)}
        >
          {options(jobs)}
        </select>
        <select
          aria-label="Segunda vaga"
          value={b.id}
          onChange={(e) => setSecond(e.target.value)}
        >
          {options(jobs.filter((j) => j !== a))}
        </select>
      </div>
      <output>
        {formatDistance(distance(a.point, b.point))} em linha reta
        {a.approximate || b.approximate ? " · estimativa" : ""}
      </output>
    </div>
  );
}

export function DestinationMap({
  applications,
  navigate,
  profilePhoto,
  userId,
  destination,
}) {
  const cities = [
    ...new Set(applications.map((job) => job.city).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const [selection, setSelection] = useState(null);
  const city =
    selection === "" || cities.includes(selection)
      ? selection
      : cities.length === 1
        ? cities[0]
        : "";
  const cityApplications = city
    ? applications.filter((job) => job.city === city)
    : applications;
  const controls = (
    <select
      aria-label="Filtrar por cidade"
      value={city}
      onChange={(e) => setSelection(e.target.value)}
    >
      <option value="">Todas as cidades</option>
      {cities.map((name) => (
        <option key={name}>{name}</option>
      ))}
    </select>
  );
  const jobs = mappedJobs(cityApplications);
  const areas = rankAreas(jobs);
  const detailed = jobs.filter((job) => job.pointPrecision !== "city");
  const totals = new Map();
  for (const job of cityApplications) {
    if (!job.neighborhood) continue;
    const name = [job.neighborhood, !city && job.city, job.uf]
      .filter(Boolean)
      .join(" · ");
    totals.set(name, (totals.get(name) || 0) + 1);
  }
  const neighborhoods = Array.from(totals, ([name, count]) => ({
    name,
    count,
  })).sort((a, b) => b.count - a.count);
  return (
    <section className="dash-card location-card">
      <div className="card-heading">
        <div>
          <span className="section-kicker">SEU DESTINO</span>
          <h2>Mapa de candidaturas</h2>
        </div>
      </div>
      <div className="map-filters">{controls}</div>
      <div className="location-content">
        <React.Suspense fallback={<p>Carregando mapa…</p>}>
          <JobMap
            jobs={jobs}
            city={city || (!cities.length ? destination : "")}
            area={areas[0]}
            profilePhoto={profilePhoto}
            userId={userId}
            navigate={navigate}
          />
        </React.Suspense>
        <div className="geo-summary">
          <strong>
            {jobs.length} de {cityApplications.length} vagas no mapa
          </strong>
          {jobs.some((j) => j.approximate) && (
            <small>
              {jobs.filter((j) => j.approximate).length} com localização
              aproximada por rua, bairro ou cidade.
            </small>
          )}
          {detailed.length < jobs.length && (
            <small>
              Pins no centro da cidade ficam fora das comparações de distância.
            </small>
          )}
          {jobs.length < cityApplications.length && (
            <small>
              Selecione a cidade com a UF nos detalhes das vagas sem pin.
            </small>
          )}
          {jobs.length > 1 && (
            <small>Toque nos números para abrir os grupos de vagas.</small>
          )}
        </div>
        <Comparison jobs={detailed} />
        <div className="geo-summary">
          <strong>Onde morar juntos?</strong>
          {areas.length ? (
            <>
              <ol>
                {areas.map((area) => (
                  <li key={area.label}>
                    {area.label} · {formatDistance(area.mean)}
                  </li>
                ))}
              </ol>
              <small>
                O círculo destaca a menor distância média em linha reta. Usamos
                o centro das vagas de cada bairro e damos o mesmo peso a cada
                pessoa com pontos visíveis. A estimativa não considera trânsito
                nem aluguel.
              </small>
            </>
          ) : (
            <small>
              Para comparar bairros, informe o bairro e localize vagas de pelo
              menos duas pessoas.
            </small>
          )}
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

export const SavedLocation = React.memo(function SavedLocation({
  job,
  user,
  preview = false,
}) {
  const jobs = mappedJobs([job]);
  if (!jobs.length) return null;
  const [pin] = jobs;
  return (
    <div className="saved-location geo-summary">
      <strong>{preview ? "Prévia da localização" : "Localização salva"}</strong>
      <React.Suspense fallback={<p>Carregando mapa…</p>}>
        <JobMap jobs={jobs} userId={user.id} profilePhoto={user.photo} />
      </React.Suspense>
      <small>
        {pin.pointPrecision === "city"
          ? "Centro da cidade · aproximado"
          : pin.pointPrecision === "neighborhood"
            ? "Bairro · aproximado"
            : pin.pointPrecision === "street"
              ? "Rua · aproximado"
              : "Endereço localizado"}
        {" · "}
        {[
          ["point", "street"].includes(pin.pointPrecision) && pin.address,
          pin.pointPrecision !== "city" && pin.neighborhood,
          pin.city,
        ]
          .filter(Boolean)
          .join(" · ")}
      </small>
    </div>
  );
});
