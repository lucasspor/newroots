import React from "react";
import { getGroupApplicationStats } from "../../../entities/application/index.js";

export function ResponseChart({ group, navigate }) {
  const people = group?.people || [];
  const stats = getGroupApplicationStats(people);
  const responseTotal = stats.reduce(
    (total, person) => total + person.responseCount,
    0,
  );
  const maxResponses = Math.max(
    1,
    ...stats.map((person) => person.responseCount),
  );

  return (
    <section className="dash-card response-card">
      <div className="card-heading">
        <div>
          <span className="section-kicker">RETORNO DAS CANDIDATURAS</span>
          <h2>Quem recebeu mais respostas</h2>
        </div>
        <span className="response-total">{responseTotal} respostas</span>
      </div>
      <p className="response-description">
        Contagem de vagas marcadas como “respondeu”.
      </p>
      {group ? (
        <div className="response-chart">
          {stats.map(({ person, responseCount }) => (
            <div className="response-chart-row" key={`response-${person.id}`}>
              <span className={`group-avatar ${person.tone || "g-a"}`}>
                {person.photo ? (
                  <img alt="" src={person.photo} />
                ) : (
                  person.name[0]
                )}
              </span>
              <span className="response-person-name">{person.name}</span>
              <div className="response-chart-track">
                <i
                  style={{
                    width: responseCount
                      ? `${Math.max(12, (responseCount / maxResponses) * 100)}%`
                      : "0%",
                  }}
                />
              </div>
              <strong>{responseCount}</strong>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <small>Crie um grupo para comparar as respostas.</small>
        </div>
      )}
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
