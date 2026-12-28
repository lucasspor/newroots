import React from "react";
import { getGroupApplicationStats } from "../../../entities/application/index.js";

export function GroupCarousel({
  group,
  groupIndex,
  groupCount,
  navigate,
  onPrevious,
  onNext,
}) {
  if (!group) {
    return (
      <section className="dash-card group-card">
        <div className="card-heading">
          <div>
            <span className="section-kicker">CRESCER EM CONJUNTO</span>
            <h2>Seus grupos</h2>
          </div>
        </div>
        <div className="empty-state">
          <strong>Seus grupos aparecem aqui</strong>
          <button
            className="outline-action"
            type="button"
            onClick={() => navigate("/grupos")}
          >
            Criar um grupo <span>→</span>
          </button>
        </div>
      </section>
    );
  }

  const people = group.people || [];
  const stats = getGroupApplicationStats(people);
  const maxApplications = Math.max(
    1,
    ...stats.map((person) => person.applicationCount),
  );

  return (
    <section className="dash-card group-card">
      <div className="card-heading">
        <div>
          <span className="section-kicker">CRESCER EM CONJUNTO</span>
          <h2>Seus grupos</h2>
        </div>
        <span className="group-count">{group.members} pessoas</span>
      </div>
      <div className="group-carousel-title">
        <button
          className="carousel-arrow"
          type="button"
          aria-label="Grupo anterior"
          onClick={onPrevious}
        >
          ‹
        </button>
        <div>
          <strong>{group.name}</strong>
          <small>
            {group.city} · {groupIndex + 1} de {groupCount}
          </small>
        </div>
        <button
          className="carousel-arrow"
          type="button"
          aria-label="Próximo grupo"
          onClick={onNext}
        >
          ›
        </button>
      </div>
      <p style={{ fontSize: "11px" }}>Candidaturas · todo o período</p>
      <div className="member-application-bars">
        {stats.map(({ person, applicationCount }) => (
          <div
            className="member-application-row"
            key={`${group.id}-${person.id}`}
          >
            <span className={`group-avatar ${person.tone || "g-a"}`}>
              {person.photo ? (
                <img alt="" src={person.photo} />
              ) : (
                person.name[0]
              )}
            </span>
            <span className="member-application-name">{person.name}</span>
            <div className="member-application-track">
              <i
                style={{
                  width: `${(applicationCount / maxApplications) * 100}%`,
                }}
              />
            </div>
            <strong>{applicationCount}</strong>
          </div>
        ))}
      </div>
      <button
        className="outline-action"
        type="button"
        onClick={() => navigate(`/grupos/${group.id}`)}
      >
        Abrir grupo <span>→</span>
      </button>
    </section>
  );
}
