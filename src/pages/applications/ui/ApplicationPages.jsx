import React, { useState } from "react";
import { WorkspaceFrame } from "../../../widgets/workspace-layout/index.js";
import {
  statusOptions,
  statusTone,
} from "../../../entities/application/index.js";
import { createApplicationDraft } from "../../../features/create-application/index.js";

export function ApplicationsPage({ applications, navigate }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Todos os estados");
  const [city, setCity] = useState("Todas as cidades");
  const filtered = applications.filter(
    (item) =>
      `${item.role} ${item.company} ${item.neighborhood} ${item.city}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (status === "Todos os estados" || item.status === status) &&
      (city === "Todas as cidades" || item.city === city),
  );
  return (
    <WorkspaceFrame
      active="applications"
      title="Candidaturas"
      eyebrow="SEU MOVIMENTO PROFISSIONAL"
      description="Acompanhe cada oportunidade e mantenha seu próximo passo à vista."
      navigate={navigate}
      action={
        <button
          className="add-application"
          type="button"
          onClick={() => navigate("/candidaturas/nova")}
        >
          <span>＋</span> Adicionar candidatura
        </button>
      }
    >
      <section className="dash-card app-list-card">
        <div className="card-heading">
          <div>
            <span className="section-kicker">PAINEL DE ACOMPANHAMENTO</span>
            <h2>
              {filtered.length} oportunidade{filtered.length === 1 ? "" : "s"}
            </h2>
          </div>
          <span className="group-count">{applications.length} no total</span>
        </div>
        <div className="application-filters">
          <input
            aria-label="Buscar candidatura"
            placeholder="Buscar cargo, empresa ou bairro"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <select
            aria-label="Filtrar por estado"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option>Todos os estados</option>
            {statusOptions.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select
            aria-label="Filtrar por cidade"
            value={city}
            onChange={(event) => setCity(event.target.value)}
          >
            <option>Todas as cidades</option>
            {[...new Set(applications.map((item) => item.city))].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
        <div className="application-list">
          {filtered.length ? (
            filtered.map((item) => (
              <button
                className="application-row application-row-button"
                key={item.id}
                type="button"
                onClick={() => navigate(`/candidaturas/${item.id}`)}
              >
                <div className={`company-mark mark-${item.tone}`}>
                  {item.initials}
                </div>
                <div className="application-info">
                  <strong>{item.role}</strong>
                  <span>
                    {item.company} <i>·</i> {item.neighborhood}, {item.city}
                  </span>
                </div>
                <div className="application-status">
                  <span className={`status-pill ${item.tone}`}>
                    <i />
                    {item.status}
                  </span>
                  <small>{item.date}</small>
                </div>
                <span className="row-chevron">›</span>
              </button>
            ))
          ) : (
            <div className="empty-state">
              <span>⌕</span>
              <strong>Nenhuma candidatura encontrada</strong>
              <small>
                Tente mudar os filtros ou adicione uma nova oportunidade.
              </small>
            </div>
          )}
        </div>
      </section>
    </WorkspaceFrame>
  );
}

export function NewApplicationPage({ navigate, onCreate }) {
  const [message, setMessage] = useState("");
  const submit = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const application = createApplicationDraft(data, {
      name: "Marina Costa",
      initials: "M",
    });
    if (!application) {
      setMessage("Preencha o cargo e a empresa para continuar.");
      return;
    }
    onCreate(application);
    navigate(`/candidaturas/${application.id}`);
  };
  return (
    <WorkspaceFrame
      active="applications"
      title="Nova candidatura"
      eyebrow="UM NOVO PASSO NA SUA JORNADA"
      description="Adicione a vaga e acompanhe o processo desde o começo."
      navigate={navigate}
    >
      <section className="dash-card form-card">
        <div className="form-card-heading">
          <span className="step-number">01</span>
          <div>
            <span className="section-kicker">DETALHES DA OPORTUNIDADE</span>
            <h2>Onde você se candidatou?</h2>
            <p>Ao salvar, o estado inicial será “Candidatura enviada”.</p>
          </div>
        </div>
        <form className="product-form" onSubmit={submit}>
          <div className="form-grid">
            <label>
              Cargo
              <input name="role" placeholder="Ex.: Product Designer" required />
            </label>
            <label>
              Empresa
              <input name="company" placeholder="Ex.: Nuvem Co." required />
            </label>
            <label>
              Link da vaga
              <input name="url" type="url" placeholder="https://..." />
            </label>
            <label>
              Cidade
              <input name="city" placeholder="Ex.: Curitiba" />
            </label>
            <label>
              Bairro ou região
              <input name="neighborhood" placeholder="Ex.: Batel" />
            </label>
            <label>
              Entrevista (se já estiver marcada)
              <input name="interviewDate" type="datetime-local" />
            </label>
            <label className="full-field">
              Observações
              <textarea
                name="notes"
                rows="3"
                placeholder="Anotações, contato ou próximos passos"
              />
            </label>
          </div>
          <div className="inline-message" role="status">
            {message}
          </div>
          <div className="form-actions">
            <button
              className="secondary-action"
              type="button"
              onClick={() => navigate("/candidaturas")}
            >
              Cancelar
            </button>
            <button className="add-application" type="submit">
              Salvar candidatura <span>→</span>
            </button>
          </div>
        </form>
      </section>
    </WorkspaceFrame>
  );
}

export function ApplicationDetailPage({ application, navigate, onUpdate }) {
  const [status, setStatus] = useState(
    application?.status || "Candidatura enviada",
  );
  const [interviewDate, setInterviewDate] = useState(
    application?.interviewDate || "",
  );
  const [notes, setNotes] = useState(application?.notes || "");
  const [responseState, setResponseState] = useState(
    application?.responseState || "nao",
  );
  const [responseNote, setResponseNote] = useState(
    application?.responseNote || "",
  );
  const [saved, setSaved] = useState(false);
  if (!application)
    return (
      <WorkspaceFrame
        active="applications"
        title="Candidatura não encontrada"
        eyebrow="OPORTUNIDADE"
        description="Não encontramos essa candidatura nesta sessão."
        navigate={navigate}
      >
        <button
          className="add-application"
          type="button"
          onClick={() => navigate("/candidaturas")}
        >
          Voltar às candidaturas
        </button>
      </WorkspaceFrame>
    );
  const save = () => {
    onUpdate(application.id, {
      status,
      tone: statusTone(status),
      interviewDate,
      notes,
      responseState,
      responseNote,
      date: "Atualizada agora",
    });
    setSaved(true);
  };
  return (
    <WorkspaceFrame
      active="applications"
      title="Detalhes da candidatura"
      eyebrow="ACOMPANHE SEU PROCESSO"
      description={`${application.company} · ${application.city || "Cidade não informada"}`}
      navigate={navigate}
      action={
        <button
          className="secondary-action"
          type="button"
          onClick={() => navigate("/candidaturas")}
        >
          ← Todas as candidaturas
        </button>
      }
    >
      <div className="detail-grid">
        <section className="dash-card detail-main">
          <div className="detail-company">
            <div className={`company-mark mark-${application.tone}`}>
              {application.initials}
            </div>
            <div>
              <span className="section-kicker">{application.company}</span>
              <h2>{application.role}</h2>
              <p>
                {application.neighborhood && `${application.neighborhood}, `}
                {application.city || "Localização a definir"}
              </p>
            </div>
          </div>
          <div className="detail-rule" />
          <div className="detail-fields">
            <label>
              Estado do processo
              <select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setSaved(false);
                }}
              >
                {statusOptions.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label>
              Recebeu resposta?
              <select
                value={responseState}
                onChange={(event) => {
                  setResponseState(event.target.value);
                  setSaved(false);
                }}
              >
                <option value="nao">Não</option>
                <option value="sim">Sim</option>
              </select>
            </label>
            <label>
              Data da entrevista
              <input
                type="datetime-local"
                value={interviewDate}
                onChange={(event) => {
                  setInterviewDate(event.target.value);
                  setSaved(false);
                }}
              />
            </label>
            <label className="full-field">
              Observação da resposta
              <textarea
                rows="3"
                value={responseNote}
                onChange={(event) => {
                  setResponseNote(event.target.value);
                  setSaved(false);
                }}
                placeholder="Ex.: recebeu retorno por e-mail, convite para entrevista..."
              />
            </label>
            <label className="full-field">
              Observações gerais
              <textarea
                rows="3"
                value={notes}
                onChange={(event) => {
                  setNotes(event.target.value);
                  setSaved(false);
                }}
                placeholder="Adicione suas anotações"
              />
            </label>
          </div>
          <div className="form-actions">
            <span className="inline-message success-text" role="status">
              {saved ? "Alterações salvas nesta sessão." : ""}
            </span>
            <button className="add-application" type="button" onClick={save}>
              Salvar alterações
            </button>
          </div>
        </section>
        <aside className="dash-card detail-side">
          <span className="section-kicker">RESUMO</span>
          <h2>Seu próximo passo</h2>
          <span className={`status-pill ${statusTone(status)}`}>
            <i />
            {status}
          </span>
          <p>
            {responseState === "sim"
              ? "Essa vaga já recebeu uma resposta."
              : "Ainda não há resposta registrada para essa vaga."}
          </p>
          {application.url && (
            <a
              className="external-job"
              href={application.url}
              target="_blank"
              rel="noreferrer"
            >
              Abrir link da vaga ↗
            </a>
          )}
          <div className="detail-tip">
            ✦ <span>Uma candidatura adicionada já começa como enviada.</span>
          </div>
        </aside>
      </div>
    </WorkspaceFrame>
  );
}
