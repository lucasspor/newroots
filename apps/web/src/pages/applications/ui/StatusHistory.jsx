import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useUser } from "../../../entities/session/index.js";
import { api } from "../../../shared/api/index.js";
import "./history.css";

const dateTime = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
});

export function StatusHistory({ applicationId }) {
  const user = useUser();
  const history = useQuery({
    queryKey: ["workspace", user.id, "history", applicationId],
    queryFn: ({ signal }) =>
      api(`/applications/${applicationId}/history`, "GET", undefined, signal),
    gcTime: 0,
  });
  return (
    <section className="status-history" aria-labelledby="history-heading">
      <h2 id="history-heading">Histórico de etapas</h2>
      {history.isPending ? (
        <p role="status">Carregando histórico…</p>
      ) : history.isError ? (
        <>
          <p role="alert">Não foi possível consultar o histórico.</p>
          <button
            type="button"
            className="secondary-action"
            onClick={() => history.refetch()}
          >
            Tentar novamente
          </button>
        </>
      ) : (
        <ol>
          {history.data.map((event, index) => (
            <li key={event.id} aria-current={index === 0 ? "step" : undefined}>
              <strong>{event.status}</strong>
              <span>
                {event.type === "created" && "Cadastro da candidatura"}
                {event.type === "baseline" &&
                  "Início do histórico. Etapas anteriores indisponíveis."}
                {event.type === "changed" && `Antes: ${event.previousStatus}`}
              </span>
              <time dateTime={event.recordedAt}>
                {dateTime.format(new Date(event.recordedAt))}
              </time>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
