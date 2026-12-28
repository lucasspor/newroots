import { Goals } from "../../../widgets/goals/index.js";
import { useUser } from "../../../entities/session/index.js";
import React from "react";
import { WorkspaceFrame } from "../../../widgets/workspace-layout/index.js";

export function JourneyPage({ navigate, groups, applications }) {
  const user = useUser();
  const destination = user.destination || groups[0]?.city;
  const steps = [
    {
      title: "Defina seu destino",
      detail: "Escolha onde você quer construir sua próxima fase.",
      done: Boolean(destination),
    },
    {
      title: "Prepare seu perfil",
      detail: "Complete o perfil com sua cidade atual.",
      done: Boolean(user.city),
    },
    {
      title: "Encontre oportunidades",
      detail: "Acompanhe vagas nas cidades e bairros que fazem sentido.",
      done: applications.length > 0,
    },
    {
      title: "Avance nos processos",
      detail: "Registre entrevistas e próximos passos das candidaturas.",
      done: applications.some(
        (a) =>
          a.interviewDate ||
          a.responseState === "sim" ||
          ["Entrevista marcada", "Aprovado"].includes(a.status),
      ),
    },
    {
      title: "Reúna seu grupo",
      detail: "Crie um grupo ou entre com um convite.",
      done: groups.length > 0,
    },
  ];
  const count = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  if (next) next.current = true;
  const progress = count * 20;
  return (
    <WorkspaceFrame
      active="journey"
      title="Minha jornada"
      eyebrow="CRESCIMENTO EM CONJUNTO"
      description="Carreira e mudança, organizadas em etapas que você pode acompanhar."
      navigate={navigate}
    >
      <div className="journey-layout">
        <section className="dash-card journey-roadmap">
          <div className="card-heading">
            <div>
              <span className="section-kicker">
                {user.city || "Origem"} → {destination || "Destino"}
              </span>
              <h2>Seu caminho até uma nova morada</h2>
            </div>
            <span className="level-badge dark-level">{count * 20} XP</span>
          </div>
          <div className="journey-progress-large">
            <div>
              <strong>{progress}%</strong>
              <span>{count} de 5 etapas concluídas</span>
            </div>
            <div className="destination-bar">
              <i style={{ width: progress + "%" }} />
            </div>
          </div>
          <div className="roadmap-list">
            {steps.map((step, index) => (
              <article
                className={`roadmap-step${step.done ? " done" : ""}${step.current ? " current" : ""}`}
                key={step.title}
              >
                <span className="roadmap-marker">
                  {step.done ? "✓" : index + 1}
                </span>
                <div>
                  <strong>{step.title}</strong>
                  <p>{step.detail}</p>
                </div>
                {step.current && (
                  <span className="roadmap-now">EM ANDAMENTO</span>
                )}
              </article>
            ))}
          </div>
        </section>
        <aside className="dash-card journey-side">
          <span className="section-kicker">SEU RITMO</span>
          <h2>Constância também é conquista</h2>
          <div className="xp-total">
            {progress} <small>XP</small>
          </div>
          <div className="xp-bar">
            <i style={{ width: progress + "%" }} />
          </div>
          <p>{next ? next.detail : "Você completou todas as etapas!"}</p>
          <button
            className="outline-action"
            type="button"
            onClick={() => navigate("/candidaturas")}
          >
            Ver candidaturas que avançam sua jornada <span>→</span>
          </button>
        </aside>
      </div>
      <Goals />
    </WorkspaceFrame>
  );
}
