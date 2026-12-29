import React from "react";

export function Brand({ navigate, mobile = false }) {
  return (
    <a
      className={`brand${mobile ? " mobile-brand" : ""}`}
      href="/"
      aria-label="Newroots, página inicial"
      onClick={(event) => {
        event.preventDefault();
        navigate("/");
      }}
    >
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 36 36" fill="none">
          <path
            d="M18 31V17"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M18 20c-7.2 0-10.6-3.6-10.6-9.4 6.8 0 10.6 3.1 10.6 9.4Z"
            fill="currentColor"
          />
          <path
            d="M18 15.5c0-6.3 3.6-9.2 10.5-9.2 0 5.7-3.4 9.2-10.5 9.2Z"
            fill="currentColor"
          />
        </svg>
      </span>
      <span>
        new<span className="brand-light">roots</span>
      </span>
    </a>
  );
}

function JourneyCard({ signup = false }) {
  if (signup) {
    return (
      <div
        className="journey-card"
        aria-label="Exemplo de progresso do plano de mudança"
      >
        <div className="journey-top">
          <div>
            <span className="journey-label">SUA JORNADA</span>
            <strong>Um passo de cada vez</strong>
          </div>
          <span className="level-badge">NÍVEL 1</span>
        </div>
        <div className="progress-meta">
          <span>Comece pelo seu perfil</span>
          <strong>0 de 5 etapas</strong>
        </div>
        <div className="progress-track">
          <span className="signup-progress" />
        </div>
        <div className="signup-note">
          <span className="signup-note-icon">✦</span>
          <span>Pequenos passos também são progresso.</span>
        </div>
      </div>
    );
  }
  return (
    <div
      className="journey-card"
      aria-label="Exemplo de progresso do plano de mudança"
    >
      <div className="journey-top">
        <div>
          <span className="journey-label">SEU PLANO DE MUDANÇA</span>
          <strong>
            São Paulo <span aria-hidden="true">→</span> Curitiba
          </strong>
        </div>
        <span className="level-badge">NÍVEL 2</span>
      </div>
      <div className="progress-meta">
        <span>Jornada em andamento</span>
        <strong>3 de 5 etapas</strong>
      </div>
      <div
        className="progress-track"
        role="img"
        aria-label="60 por cento das etapas concluídas"
      >
        <span />
      </div>
      <div className="milestones">
        <span className="milestone done">
          <i>✓</i>Plano
        </span>
        <span className="milestone done">
          <i>✓</i>Currículo
        </span>
        <span className="milestone active">
          <i>3</i>Vagas
        </span>
        <span className="milestone">
          <i>4</i>Entrevista
        </span>
        <span className="milestone">
          <i>5</i>Mudar
        </span>
      </div>
      <div className="streak">
        <span className="streak-icon">✦</span>
        <span>
          <strong>+ 20 pontos</strong>
          <small>Conquista desbloqueada: primeiro passo</small>
        </span>
        <span className="streak-count">+20 XP</span>
      </div>
    </div>
  );
}

export function WelcomePanel({ signup = false, navigate }) {
  return (
    <section className="welcome-panel" aria-label="Sobre o Newroots">
      <Brand navigate={navigate} />
      <div className="welcome-copy">
        <div className="eyebrow">
          <span className="eyebrow-dot" />
          {signup
            ? "UM NOVO CAPÍTULO COMEÇA AQUI"
            : "CARREIRA, MUDANÇA E NOVOS COMEÇOS"}
        </div>
        <h1>
          {signup ? (
            <>
              Seu próximo passo
              <br />
              cria novas <em>raízes.</em>
            </>
          ) : (
            <>
              Novos planos.
              <br />
              Novas <em>raízes.</em>
            </>
          )}
        </h1>
        <p>
          {signup
            ? "Junte seus planos de carreira e mudança em uma jornada que você pode construir com outras pessoas."
            : "Acompanhe seu crescimento profissional e transforme a mudança para uma nova cidade em um plano possível, etapa por etapa."}
        </p>
      </div>
      <JourneyCard signup={signup} />
      <div className="decor decor-ring" aria-hidden="true" />
      <div className="decor decor-spark" aria-hidden="true">
        ✳
      </div>
      <span className="panel-note">
        {signup ? "SEU FUTURO, NO SEU RITMO" : "FEITO PARA CAMINHAR EM GRUPO"}
      </span>
    </section>
  );
}

export function GoogleButton({ children, onClick }) {
  return (
    <button className="google-button" type="button" onClick={onClick}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M19.6 10.23c0-.68-.06-1.36-.18-2.03H10v3.84h5.39a4.62 4.62 0 0 1-2 3.03v2.48h3.22c1.88-1.73 2.99-4.28 2.99-7.32Z"
        />
        <path
          fill="#34A853"
          d="M10 20c2.7 0 4.97-.9 6.63-2.45l-3.22-2.48c-.9.61-2.04.97-3.41.97-2.61 0-4.82-1.76-5.61-4.13H1.07v2.56A10 10 0 0 0 10 20Z"
        />
        <path
          fill="#FBBC05"
          d="M4.39 11.91a6.02 6.02 0 0 1 0-3.82V5.53H1.07a10 10 0 0 0 0 8.94l3.32-2.56Z"
        />
        <path
          fill="#EA4335"
          d="M10 3.96c1.47 0 2.79.5 3.83 1.52l2.87-2.87C14.96.97 12.7 0 10 0a10 10 0 0 0-8.93 5.53l3.32 2.56C5.18 5.72 7.39 3.96 10 3.96Z"
        />
      </svg>
      {children}
    </button>
  );
}

export function MailIcon() {
  return (
    <svg
      className="input-icon"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="2.5"
        y="4"
        width="15"
        height="12"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="m3.5 5 6.5 5 6.5-5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PersonIcon() {
  return (
    <svg
      className="input-icon"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="10" cy="6.4" r="3" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M3.5 17c.4-3.1 2.7-4.8 6.5-4.8s6.1 1.7 6.5 4.8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LockIcon({ confirmed = false }) {
  return (
    <svg
      className="input-icon"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="3.2"
        y="8"
        width="13.6"
        height="9"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M6.2 8V5.7a3.8 3.8 0 0 1 7.6 0V8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {confirmed ? (
        <path
          d="m8 12.5 1.4 1.4 2.8-3"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <circle cx="10" cy="12.5" r="1" fill="currentColor" />
      )}
    </svg>
  );
}

export function EyeButton({ visible, onClick }) {
  return (
    <button
      className="show-password"
      type="button"
      onClick={onClick}
      aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
    >
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path
          d="M2 10s2.9-5 8-5 8 5 8 5-2.9 5-8 5-8-5-8-5Z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <circle
          cx="10"
          cy="10"
          r="2.2"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </svg>
    </button>
  );
}

export function Footer() {
  return (
    <footer className="form-footer">
      <span>© 2025 Newroots</span>
      <a href="/privacidade.html" target="_blank" rel="noreferrer">
        Privacidade
      </a>
      <span className="footer-separator">·</span>
      <a href="/termos.html" target="_blank" rel="noreferrer">
        Termos de uso
      </a>
    </footer>
  );
}
