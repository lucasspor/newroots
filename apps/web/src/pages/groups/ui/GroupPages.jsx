import React, { useState } from "react";
import { WorkspaceFrame } from "../../../widgets/workspace-layout/index.js";
import { createGroupDraft } from "../../../features/create-group/index.js";

export function GroupsPage({ groups, navigate, onCreate }) {
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [message, setMessage] = useState("");
  const create = (event) => {
    event.preventDefault();
    const group = createGroupDraft(name, city);
    if (!group) {
      setMessage("Dê um nome para o grupo.");
      return;
    }
    onCreate(group);
    setName("");
    setCity("");
    setMessage("Grupo criado nesta sessão.");
  };
  return (
    <WorkspaceFrame
      active="groups"
      title="Meus grupos"
      eyebrow="PLANOS COMPARTILHADOS"
      description="Compartilhe oportunidades e acompanhe os planos de quem vai com você."
      navigate={navigate}
    >
      <div className="groups-layout">
        <section className="dash-card">
          <div className="card-heading">
            <div>
              <span className="section-kicker">SUA REDE</span>
              <h2>
                {groups.length} grupo{groups.length === 1 ? "" : "s"}
              </h2>
            </div>
            <span className="group-count">Compartilhamento privado</span>
          </div>
          <div className="group-list">
            {groups.map((group, index) => (
              <button
                className="group-list-item"
                key={group.id}
                type="button"
                onClick={() => navigate(`/grupos/${group.id}`)}
              >
                <div className={`group-icon group-icon-${index % 3}`}>◎</div>
                <div>
                  <strong>{group.name}</strong>
                  <span>
                    {group.city} · {group.members} pessoa
                    {group.members === 1 ? "" : "s"}
                  </span>
                </div>
                <span className="group-updates">{group.updates} novidades</span>
                <span className="row-chevron">›</span>
              </button>
            ))}
          </div>
          {groups.length === 0 && (
            <div className="empty-state">
              <span>◎</span>
              <strong>Seu primeiro grupo começa aqui</strong>
              <small>
                Crie um grupo e convide as pessoas que fazem parte do seu plano.
              </small>
            </div>
          )}
        </section>
        <section className="dash-card create-group-card">
          <span className="section-kicker">NOVO ESPAÇO</span>
          <h2>Crie um grupo</h2>
          <p>Reúna quem está planejando a mudança com você.</p>
          <form className="product-form" onSubmit={create}>
            <label>
              Nome do grupo
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ex.: Planos para Curitiba"
              />
            </label>
            <label>
              Cidade de destino
              <input
                value={city}
                onChange={(event) => setCity(event.target.value)}
                placeholder="Ex.: Curitiba"
              />
            </label>
            <div className="inline-message" role="status">
              {message}
            </div>
            <button className="add-application" type="submit">
              Criar grupo <span>→</span>
            </button>
          </form>
        </section>
      </div>
    </WorkspaceFrame>
  );
}

export function GroupDetailPage({ group, navigate }) {
  if (!group)
    return (
      <WorkspaceFrame
        active="groups"
        title="Grupo não encontrado"
        eyebrow="ESPAÇO COMPARTILHADO"
        description="Não encontramos esse grupo nesta sessão."
        navigate={navigate}
      >
        <button
          className="add-application"
          type="button"
          onClick={() => navigate("/grupos")}
        >
          Voltar aos grupos
        </button>
      </WorkspaceFrame>
    );
  return (
    <WorkspaceFrame
      active="groups"
      title={group.name}
      eyebrow="GRUPO COMPARTILHADO"
      description={`${group.city} · ${group.members} pessoas acompanhando o plano`}
      navigate={navigate}
      action={
        <button
          className="secondary-action"
          type="button"
          onClick={() => navigate("/grupos")}
        >
          ← Todos os grupos
        </button>
      }
    >
      <div className="group-detail-grid">
        <section className="dash-card">
          <div className="card-heading">
            <div>
              <span className="section-kicker">ATIVIDADE DO GRUPO</span>
              <h2>Oportunidades compartilhadas</h2>
            </div>
            <button
              className="add-application"
              type="button"
              onClick={() => navigate("/candidaturas/nova")}
            >
              ＋ Compartilhar vaga
            </button>
          </div>
          <div className="group-highlight large-highlight">
            <span className="highlight-bubble">L</span>
            <p>
              <strong>Lucas compartilhou Frontend Developer</strong>
              <small>Vaga em Curitiba · adicionada há 2 horas</small>
            </p>
            <button
              className="secondary-action"
              type="button"
              onClick={() => navigate("/candidaturas")}
            >
              Ver vagas
            </button>
          </div>
          <div className="group-highlight large-highlight">
            <span className="highlight-bubble">M</span>
            <p>
              <strong>Marina marcou uma entrevista</strong>
              <small>Nuvem Co. · hoje às 14h30</small>
            </p>
            <button
              className="secondary-action"
              type="button"
              onClick={() => navigate("/candidaturas/nuvem")}
            >
              Ver processo
            </button>
          </div>
        </section>
        <aside className="dash-card members-card">
          <span className="section-kicker">PESSOAS</span>
          <h2>No plano com você</h2>
          <div className="member-row">
            <span className="group-avatar g-a">M</span>
            <span>
              <strong>Marina Costa</strong>
              <small>Você</small>
            </span>
          </div>
          <div className="member-row">
            <span className="group-avatar g-b">L</span>
            <span>
              <strong>Lucas Almeida</strong>
              <small>3 candidaturas</small>
            </span>
          </div>
          <div className="member-row">
            <span className="group-avatar g-c">R</span>
            <span>
              <strong>Rafaela Nunes</strong>
              <small>2 candidaturas</small>
            </span>
          </div>
          <button
            className="outline-action"
            type="button"
            onClick={() =>
              navigator.clipboard?.writeText(
                `Newroots · convite para ${group.name}`,
              )
            }
          >
            Copiar convite <span>↗</span>
          </button>
        </aside>
      </div>
    </WorkspaceFrame>
  );
}
