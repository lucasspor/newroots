import { Goals } from "../../../widgets/goals/index.js";
import { useQuery } from "@tanstack/react-query";
import { api, useAction } from "../../../shared/api/index.js";
import { parseInvite } from "../../../entities/group/invite.js";
import { Members, Activity } from "./GroupControls.jsx";
import "./groups.css";
import React, { useState } from "react";
import { WorkspaceFrame } from "../../../widgets/workspace-layout/index.js";

export function GroupsPage({ groups, navigate, write, invite }) {
  const { message, pending, run } = useAction();
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [code, setCode] = useState(invite);
  const [joining, setJoining] = useState(false);
  const preview = useQuery({
    queryKey: ["invite", invite],
    enabled: Boolean(invite),
    gcTime: 0,
    queryFn: ({ signal }) =>
      api("/groups/preview", "POST", { inviteCode: invite }, signal),
  });
  function create(event) {
    event.preventDefault();
    const join = event.currentTarget.id === "join";
    setJoining(join);
    run(async () => {
      const group = await write(
        join ? "/groups/join" : "/groups",
        "POST",
        join ? { inviteCode: parseInvite(code) } : { name, city },
      );
      navigate("/grupos/" + group.id, Boolean(invite));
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
      {invite && (
        <section className="dash-card invite-review">
          <span className="section-kicker">CONVITE DE GRUPO</span>
          {preview.isPending ? (
            <p>Consultando convite…</p>
          ) : preview.isError ? (
            <p role="alert">{preview.error.message}</p>
          ) : (
            <>
              <h2>
                {preview.data.name} · {preview.data.city}
              </h2>
              <p>
                O grupo verá seu nome e sua foto. Suas candidaturas continuam
                privadas até você compartilhá-las.
              </p>
              <form id="join" onSubmit={create}>
                <button className="add-application" disabled={pending}>
                  Entrar no grupo
                </button>
              </form>
              {joining && <p role="alert">{message}</p>}
            </>
          )}
          <button
            className="secondary-action"
            onClick={() => navigate("/grupos", true)}
          >
            Dispensar convite
          </button>
        </section>
      )}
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
              {!joining && message}
            </div>
            <button
              className="add-application"
              disabled={pending}
              type="submit"
            >
              Criar grupo <span>→</span>
            </button>
          </form>
          {!invite && (
            <>
              <div className="settings-divider" />
              <h2>Entrar com convite</h2>
              <form className="product-form" id="join" onSubmit={create}>
                <label>
                  Código ou link do convite
                  <input
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Cole o convite recebido"
                  />
                </label>
                {joining && <span role="alert">{message}</span>}
                <button disabled={pending} className="secondary-action">
                  Entrar no grupo
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </WorkspaceFrame>
  );
}

export function GroupDetailPage({ group, navigate, applications, write }) {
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

          <Activity group={group} />
        </section>
        <Members group={group} navigate={navigate} write={write} />
      </div>
      <Goals key={group.id} group={group} />
    </WorkspaceFrame>
  );
}
