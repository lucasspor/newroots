import React, { useState } from "react";
import { indicators, percentage } from "../model/indicators.js";
import "./indicators.css";

function GroupProgress({ city, progress }) {
  const { members, approved, interviewed, applied, rate } = progress;
  return (
    <div className="move-progress">
      <div className="indicator-line">
        <h3>Plano de mudança · {city}</h3>
        <strong>{rate}%</strong>
      </div>
      <progress
        aria-label="Integrantes com aprovação no destino"
        value={approved}
        max={members}
      />
      <p>
        {approved} de {members} {members === 1 ? "integrante" : "integrantes"}{" "}
        com aprovação no destino.
      </p>
      <p>
        Com candidatura em {city} · {applied} de {members}
        <br />
        Com entrevista registrada · {interviewed} de {members}
      </p>
    </div>
  );
}

export function ResponseChart({ group, user, applications, navigate }) {
  const [days, setDays] = useState(0);
  const [personal, setPersonal] = useState(false);
  const selected = personal ? null : group;
  const { total, responses, rate, ranking, progress } = indicators({
    applications,
    user,
    group: selected,
    days,
  });
  return (
    <section
      className="dash-card response-card indicators"
      aria-label="Painel de indicadores"
    >
      <div className="card-heading">
        <div>
          <span className="section-kicker">INDICADORES</span>
          <h2>Retorno das candidaturas</h2>
        </div>
        <span className="response-total">
          {responses} {responses === 1 ? "resposta" : "respostas"}
        </span>
      </div>
      <div className="indicator-filters">
        {group && (
          <label>
            Visualização
            <select
              value={personal ? "mine" : "group"}
              onChange={(e) => setPersonal(e.target.value === "mine")}
            >
              <option value="group">Grupo · {group.name}</option>
              <option value="mine">Minhas candidaturas</option>
            </select>
          </label>
        )}
        <label>
          Data de cadastro
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          >
            <option value="0">Todo o período</option>
            {[7, 30, 90].map((n) => (
              <option key={n} value={n}>
                Últimos {n} dias
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="rate-summary" role="status">
        <strong>{rate === null ? "—" : rate + "%"}</strong>
        <span>
          {total ? (
            <>
              {responses} de {total}{" "}
              {total === 1
                ? "candidatura com resposta"
                : "candidaturas com resposta"}
            </>
          ) : (
            "Nenhuma candidatura neste período."
          )}
        </span>
      </div>
      <p>
        {selected
          ? "Somente vagas compartilhadas com o grupo selecionado."
          : "Todas as suas vagas, inclusive as privadas."}{" "}
        A taxa considera respostas marcadas como “Sim”.
      </p>
      {selected && total > 0 && (
        <>
          <h3>Quem recebeu mais respostas</h3>
          <div className="response-chart">
            {ranking.map(({ person, total, responses }) => (
              <div className="response-chart-row" key={person.id}>
                <span className={`group-avatar ${person.tone || "g-a"}`}>
                  {person.photo ? (
                    <img alt="" src={person.photo} />
                  ) : (
                    person.name[0]
                  )}
                </span>
                <span className="response-person-name" title={person.name}>
                  {person.name}
                </span>
                <div className="response-chart-track">
                  <i
                    style={{
                      width:
                        (100 * responses) / (ranking[0].responses || 1) + "%",
                    }}
                  />
                </div>
                <strong>
                  {responses}/{total} ·{" "}
                  {total ? percentage(responses, total) + "%" : "—"}
                </strong>
              </div>
            ))}
          </div>
        </>
      )}
      {progress && <GroupProgress city={selected.city} progress={progress} />}
      <button
        className="map-link response-action"
        type="button"
        onClick={() => navigate("/candidaturas")}
      >
        Registrar resposta ou observação <span>→</span>
      </button>
    </section>
  );
}
