import React, { useState } from "react";
import { WorkspaceFrame } from "../../../widgets/workspace-layout/index.js";
import { useAction } from "../../../shared/api/index.js";
import { useUser } from "../../../entities/session/index.js";
export function GroupsPage({ groups, navigate, write }) {
  const { message, pending, run } = useAction();
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [code, setCode] = useState("");
  function create(event) {
    event.preventDefault();
    const join = event.currentTarget.id === "join";
    run(async () => {
      const group = await write(
        join ? "/groups/join" : "/groups",
        "POST",
        join ? { inviteCode: code.trim() } : { name, city },
      );
      navigate("/grupos/" + group.id);
    });
  }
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
                <span className="group-updates">
                  {group.people.reduce((n, p) => n + p.applications, 0)} vagas
                </span>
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
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ex.: Planos para Curitiba"
              />
            </label>
            <label>
              Cidade de destino
              <input
                required
                value={city}
                onChange={(event) => setCity(event.target.value)}
                placeholder="Ex.: Curitiba"
              />
            </label>
            <div className="inline-message" role="status">
              {message}
            </div>
            <button
              className="add-application"
              disabled={pending}
              type="submit"
            >
              Criar grupo <span>→</span>
            </button>
          </form>
          <div className="settings-divider" />
          <h2>Entrar com convite</h2>
          <form className="product-form" id="join" onSubmit={create}>
            <label>
              Código do convite
              <input
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Cole o código recebido"
              />
            </label>
            <button disabled={pending} className="secondary-action">
              Entrar no grupo
            </button>
          </form>
        </section>
      </div>
    </WorkspaceFrame>
  );
}

export function GroupDetailPage({ group, navigate, applications }) {
  const user = useUser();
  const [notice, setNotice] = useState("");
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
              onClick={() => navigate("/candidaturas/nova?grupo=" + group.id)}
            >
              ＋ Compartilhar vaga
            </button>
          </div>

          {applications.length === 0 && (
            <p className="empty-state">Nenhuma vaga compartilhada ainda.</p>
          )}
          {applications.map((a) => (
            <div className="group-highlight large-highlight" key={a.id}>
              <span className="highlight-bubble">{a.ownerInitials}</span>
              <p>
                <strong>
                  {a.role} · {a.company}
                </strong>
                <small>
                  {a.ownerName} · {a.city} · {a.status}
                </small>
              </p>
              <button
                className="secondary-action"
                onClick={() => navigate("/candidaturas/" + a.id)}
              >
                Ver processo
              </button>
            </div>
          ))}
        </section>
        <aside className="dash-card members-card">
          <span className="section-kicker">PESSOAS</span>
          <h2>No plano com você</h2>
          {group.people.map((person) => (
            <div className="member-row" key={person.id}>
              <span className="group-avatar g-a">
                {person.photo ? (
                  <img alt="" src={person.photo} />
                ) : (
                  person.name[0]
                )}
              </span>
              <span>
                <strong>
                  {person.name}
                  {user.id === person.id ? " (você)" : ""}
                </strong>
                <small>
                  {person.applications} candidaturas · {person.responses}{" "}
                  respostas
                </small>
              </span>
            </div>
          ))}
          {group.inviteCode && (
            <div className="product-form">
              <label>
                Código do convite
                <input
                  readOnly
                  onFocus={(e) => e.target.select()}
                  value={group.inviteCode}
                />
              </label>
              <button
                className="outline-action"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(group.inviteCode);
                    setNotice("Código copiado.");
                  } catch {
                    setNotice("Selecione e copie o código acima.");
                  }
                }}
              >
                Copiar código
              </button>
              <small role="status">{notice}</small>
            </div>
          )}
        </aside>
      </div>
    </WorkspaceFrame>
  );
}
