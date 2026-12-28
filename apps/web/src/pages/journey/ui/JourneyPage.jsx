import React from "react";
import { WorkspaceFrame } from "../../../widgets/workspace-layout/index.js";

export function JourneyPage({ navigate }) {
  const steps = [
    {
      title: "Defina seu destino",
      detail: "Escolha onde você quer construir sua próxima fase.",
      done: true,
    },
    {
      title: "Prepare seu perfil",
      detail: "Organize currículo, portfólio e objetivos de carreira.",
      done: true,
    },
    {
      title: "Encontre oportunidades",
      detail: "Acompanhe vagas nas cidades e bairros que fazem sentido.",
      done: true,
    },
    {
      title: "Avance nos processos",
      detail: "Registre entrevistas e próximos passos das candidaturas.",
      current: true,
    },
    {
      title: "Planeje a mudança",
      detail: "Combine prazos e próximos passos com seu grupo.",
    },
  ];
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
              <span className="section-kicker">SÃO PAULO → CURITIBA</span>
              <h2>Seu caminho até uma nova morada</h2>
            </div>
            <span className="level-badge dark-level">NÍVEL 2 · 120 XP</span>
          </div>
          <div className="journey-progress-large">
            <div>
              <strong>60%</strong>
              <span>3 de 5 etapas concluídas</span>
            </div>
            <div className="destination-bar">
              <i />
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
            120 <small>XP</small>
          </div>
          <div className="xp-bar">
            <i />
          </div>
          <p>Mais 80 XP para chegar ao nível 3.</p>
          <div className="achievement">
            <span>✦</span>
            <div>
              <strong>Primeiro passo</strong>
              <small>Você começou a construir seu plano.</small>
            </div>
            <b>+20 XP</b>
          </div>
          <button
            className="outline-action"
            type="button"
            onClick={() => navigate("/candidaturas")}
          >
            Ver candidaturas que avançam sua jornada <span>→</span>
          </button>
        </aside>
      </div>
    </WorkspaceFrame>
  );
}
