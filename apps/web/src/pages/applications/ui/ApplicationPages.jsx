import { SavedLocation } from "../../../widgets/destination-map/index.js";
import { createLocationSearch } from "../model/locationSearch.js";
import { normalizeLocation } from "../../../shared/lib/cities.js";
import { LocationFields } from "./LocationFields.jsx";
import { StatusHistory } from "./StatusHistory.jsx";
import { useAction } from "../../../shared/api/index.js";
import { useUser } from "../../../entities/session/index.js";
import React, { useState } from "react";
import { WorkspaceFrame } from "../../../widgets/workspace-layout/index.js";
import {
  statusOptions,
  statusTone,
} from "../../../entities/application/index.js";
import { createApplicationDraft } from "../../../features/create-application/index.js";

export function ApplicationsPage({ applications, navigate }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Todas as etapas");
  const [uf, setUf] = useState("");
  const byState = applications.filter((a) => !uf || a.uf === uf);
  const [city, setCity] = useState("Todas as cidades");
  const searchText = normalizeLocation(query);
  const [district, setDistrict] = useState("");
  const local = byState.filter(
    (a) => city === "Todas as cidades" || a.city === city,
  );
  const filtered = byState.filter(
    (item) =>
      (!district || item.neighborhood === district) &&
      normalizeLocation(
        [
          item.role,
          item.company,
          item.address,
          item.neighborhood,
          item.city,
        ].join(" "),
      ).includes(searchText) &&
      (status === "Todas as etapas" || item.status === status) &&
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
            placeholder="Buscar cargo, empresa ou local"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <select
            aria-label="Filtrar por UF"
            value={uf}
            onChange={(e) => {
              setUf(e.target.value);
              setCity("Todas as cidades");
              setDistrict("");
            }}
          >
            <option value="">Todos os estados</option>
            {[...new Set(applications.map((a) => a.uf).filter(Boolean))]
              .sort()
              .map((code) => (
                <option key={code}>{code}</option>
              ))}
          </select>
          <select
            aria-label="Filtrar por etapa"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option>Todas as etapas</option>
            {statusOptions.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select
            aria-label="Filtrar por cidade"
            value={city}
            onChange={(event) => {
              setCity(event.target.value);
              setDistrict("");
            }}
          >
            <option>Todas as cidades</option>
            {[...new Set(byState.map((item) => item.city))].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select
            aria-label="Bairro"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
          >
            <option value="">Todos os bairros</option>
            {[...new Set(local.map((a) => a.neighborhood).filter(Boolean))].map(
              (r) => (
                <option key={r}>{r}</option>
              ),
            )}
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
                    {item.company} <i>·</i>{" "}
                    {[item.neighborhood, item.city, item.uf]
                      .filter(Boolean)
                      .join(", ")}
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

function Sharing({ groups, value, onChange, job }) {
  return (
    <div className="full-field sharing-options">
      <label>
        Compartilhar com
        <select
          name="groupId"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">Somente eu</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
      {value && (
        <div className="sharing-options" key={value}>
          <small>
            O grupo verá vaga, link, etapa, histórico, resposta (sim ou não),
            cidade e bairro. Selecione o que mais deseja compartilhar.
          </small>
          {job?.groupId && job.groupId !== value ? (
            <small>
              Ao mudar de grupo, os dados extras ficam privados. Salve antes de
              escolher novamente.
            </small>
          ) : (
            Object.entries({
              shareAddress: "Endereço e coordenadas",
              shareInterview: "Data e hora da entrevista",
              shareNotes: "Compartilhar anotações e observação da resposta",
            }).map(([field, title]) => (
              <label className="share-choice" key={field}>
                <input
                  type="checkbox"
                  name={field}
                  defaultChecked={job?.[field] || false}
                />
                {title}
              </label>
            ))
          )}
        </div>
      )}
    </div>
  );
}
export function NewApplicationPage({ navigate, write, groups }) {
  const { pending, message, run } = useAction();
  const [locationSearch] = useState(() => createLocationSearch());
  const selected = new URLSearchParams(location.search).get("grupo");
  const [groupId, setGroup] = useState(
    groups.find((g) => g.id === selected)?.id || "",
  );
  const submit = (e) => {
    e.preventDefault();
    const data = createApplicationDraft(new FormData(e.currentTarget));
    run(async () => {
      const application = await write(
        "/applications",
        "POST",
        await locationSearch.resolve(data),
      );
      navigate("/candidaturas/" + application.id);
    });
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
            <label className="full-field">
              Link da vaga
              <input name="url" type="url" placeholder="https://..." />
            </label>
            <LocationFields lookup={locationSearch} />
            <label>
              Entrevista (se já estiver marcada)
              <input name="interviewDate" type="datetime-local" />
            </label>
            <Sharing groups={groups} value={groupId} onChange={setGroup} />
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
            <button
              disabled={pending}
              className="add-application"
              type="submit"
            >
              Salvar candidatura <span>→</span>
            </button>
          </div>
        </form>
      </section>
    </WorkspaceFrame>
  );
}

export function ApplicationDetailPage({
  application,
  navigate,
  write,
  groups,
}) {
  const { pending, message, run } = useAction();
  const [locationSearch] = useState(() => createLocationSearch());
  const [groupId, setGroup] = useState(application?.groupId || "");
  const user = useUser();
  const mine = user.id === application?.ownerId;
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
  const path = "/applications/" + application.id;
  const remove = () => {
    if (confirm("Excluir esta candidatura definitivamente?"))
      run(async () => {
        await write(path, "DELETE", {});
        navigate("/candidaturas", true);
      });
  };
  const save = (e) => {
    e.preventDefault();
    const data = createApplicationDraft(new FormData(e.currentTarget));
    run(async () => {
      setSaved(false);
      await write(path, "PATCH", {
        ...(await locationSearch.resolve(data, application)),
        status,
        interviewDate,
        notes,
        responseState,
        responseNote,
        groupId: groupId || null,
      });
      setSaved(true);
    });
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
          <p>
            {mine
              ? "Sua candidatura"
              : "Compartilhada por " +
                application.ownerName +
                " · somente leitura"}
          </p>
          <form onSubmit={save} onChange={() => setSaved(false)}>
            <fieldset
              className="detail-fields"
              disabled={!mine || pending}
              style={{ border: 0, minWidth: 0, padding: 0 }}
            >
              {Object.entries({
                role: "Cargo",
                company: "Empresa",
                url: "Link da vaga",
              }).map(([key, title]) => (
                <label
                  key={key}
                  className={key === "url" ? "full-field" : undefined}
                >
                  {title}
                  <input
                    name={key}
                    type={key === "url" ? "url" : "text"}
                    required={["city", "role", "company"].includes(key)}
                    defaultValue={application[key]}
                  />
                </label>
              ))}
              <LocationFields
                key={[
                  application.latitude,
                  application.longitude,
                  application.pointPrecision,
                  application.city,
                  application.uf,
                ].join(":")}
                lookup={locationSearch}
                job={application}
                editable={mine}
                onEdit={() => setSaved(false)}
              />
              {mine && (
                <Sharing
                  job={application}
                  groups={groups}
                  value={groupId}
                  onChange={setGroup}
                />
              )}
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
              {(mine || application.shareInterview) && (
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
              )}
              {(mine || application.shareNotes) && (
                <>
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
                </>
              )}
            </fieldset>
            {mine && (
              <div className="form-actions">
                <span role="status" className="inline-message">
                  {message || (saved ? "Alterações salvas." : "")}
                </span>
                <button
                  type="button"
                  className="secondary-action"
                  disabled={pending}
                  onClick={remove}
                >
                  Excluir
                </button>
                <button
                  className="add-application"
                  type="submit"
                  disabled={pending}
                >
                  Salvar alterações
                </button>
              </div>
            )}
          </form>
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
          {!mine && <SavedLocation job={application} user={user} />}
          <StatusHistory applicationId={application.id} />
        </aside>
      </div>
    </WorkspaceFrame>
  );
}
