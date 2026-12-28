import React from "react";
export function WorkspaceSidebar({ active, navigate }) {
  const navItems = [
    { key: "dashboard", label: "Visão geral", icon: "▦", path: "/inicio" },
    {
      key: "applications",
      label: "Candidaturas",
      icon: "↗",
      path: "/candidaturas",
    },
    { key: "journey", label: "Minha jornada", icon: "⌁", path: "/jornada" },
    { key: "groups", label: "Meus grupos", icon: "◎", path: "/grupos" },
  ];
  return (
    <aside className="dash-sidebar">
      <a
        className="dash-brand"
        href="/inicio"
        onClick={(event) => {
          event.preventDefault();
          navigate("/inicio");
        }}
      >
        <span className="dash-brand-mark">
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
          new<span>roots</span>
        </span>
      </a>
      <div className="dash-group-label">ESPAÇO PESSOAL</div>
      <nav className="dash-nav" aria-label="Navegação principal">
        {navItems.map((item) => (
          <a
            key={item.key}
            className={active === item.key ? "active" : ""}
            href={item.path}
            onClick={(event) => {
              event.preventDefault();
              navigate(item.path);
            }}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </a>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-tip">
          <span className="tip-star">✦</span>
          <strong>Um passo por vez</strong>
          <p>Pequenas ações fazem seu plano avançar.</p>
        </div>
        <button
          className="sidebar-profile"
          type="button"
          onClick={() => navigate("/perfil/configuracoes")}
        >
          <span className="profile-avatar">M</span>
          <span>
            <strong>Marina Costa</strong>
            <small>Meu perfil</small>
          </span>
          <span className="profile-more">···</span>
        </button>
      </div>
    </aside>
  );
}

export function WorkspaceFrame({
  active,
  title,
  eyebrow,
  description,
  navigate,
  action,
  children,
}) {
  return (
    <main className="dashboard-shell">
      <WorkspaceSidebar active={active} navigate={navigate} />
      <section className="dash-main">
        <header className="dash-topbar">
          <div className="breadcrumb">
            Seu espaço <span>/</span> <strong>{title}</strong>
          </div>
          <div className="topbar-actions">
            <button
              className="icon-button"
              aria-label="Notificações"
              type="button"
            >
              <svg viewBox="0 0 20 20" fill="none">
                <path
                  d="M15 7a5 5 0 0 0-10 0c0 5-2 5-2 6h14c0-1-2-1-2-6ZM8 16h4"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <i />
            </button>
            <span className="profile-avatar top-avatar">M</span>
          </div>
        </header>
        <div className="dash-content">
          <div className="dash-welcome">
            <div>
              <div className="dash-eyebrow">{eyebrow}</div>
              <h1>{title}</h1>
              <p>{description}</p>
            </div>
            {action}
          </div>
          {children}
          <footer className="dash-footer">
            Cada passo conta. <span>Newroots</span> · Sua jornada, no seu ritmo.
          </footer>
        </div>
      </section>
    </main>
  );
}
