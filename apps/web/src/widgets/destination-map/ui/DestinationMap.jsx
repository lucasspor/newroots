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
        {a.approximate || b.approximate ? " · estimativa por bairro" : ""}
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
  const [filters, setFilters] = useState({
    city: destination || applications[0]?.city || "",
  });
  const fields = [
    ["uf", "UF", "Todos os estados"],
    ["city", "cidade", "Todas as cidades"],
    ["region", "região", "Todas as regiões"],
    ["neighborhood", "bairro", "Todos os bairros"],
  ];
  let cityApplications = applications;
  const active = {};
  const controls = fields.map(([key, title, all]) => {
    const values = new Set(
      cityApplications.map((job) => job[key]).filter(Boolean),
    );
    if (key === "city" && destination && !active.uf) values.add(destination);
    const value = values.has(filters[key]) ? filters[key] : "";
    const previous = { ...active };
    if (value) {
      active[key] = value;
      cityApplications = cityApplications.filter((job) => job[key] === value);
    }
    return (
      <select
        key={key}
        aria-label={"Filtrar por " + title}
        value={value}
        onChange={(e) => setFilters({ ...previous, [key]: e.target.value })}
      >
        <option value="">{all}</option>
        {[...values]
          .sort((a, b) => a.localeCompare(b, "pt-BR"))
          .map((v) => (
            <option key={v}>{v}</option>
          ))}
      </select>
    );
  });
  const jobs = mappedJobs(cityApplications);
  const areas = rankAreas(jobs);
  const totals = new Map();
  for (const job of cityApplications) {
    if (!job.neighborhood) continue;
    const name = [
      job.neighborhood,
      !active.city && job.city,
      !active.uf && job.uf,
    ]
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
            city={active.city}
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
              aproximada pelo centro do bairro.
            </small>
          )}
          {jobs.length < cityApplications.length && (
            <small>
              Localize o endereço ou informe coordenadas nos detalhes das vagas
              sem ponto.
            </small>
          )}
          {jobs.length > 1 && (
            <small>Toque nos números para abrir os grupos de vagas.</small>
          )}
        </div>
        <Comparison jobs={jobs} />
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
                o centro das vagas de cada bairro ou região e damos o mesmo peso
                a cada pessoa com pontos visíveis. A estimativa não considera
                trânsito nem aluguel.
              </small>
            </>
          ) : (
            <small>
              Para comparar regiões, inclua pontos de pelo menos duas pessoas e
              informe bairro ou região.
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
