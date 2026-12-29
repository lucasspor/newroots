import { InterviewAlerts } from "./InterviewAlerts.jsx";
import React, { useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useUser } from "../../entities/session/index.js";
import { api, useAction } from "../../shared/api/index.js";
import "./notifications.css";

export function Notifications({ navigate }) {
  const user = useUser();
  const dialog = useRef(null);
  const { run, message, pending } = useAction();
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const suffix = "?zone=" + encodeURIComponent(zone);
  const query = useQuery({
    queryKey: ["workspace", user.id, "notifications", zone, user.notifications],
    queryFn: ({ signal }) =>
      api("/notifications" + suffix, "GET", undefined, signal),
    refetchInterval: 30000,
    refetchIntervalInBackground: true,
    gcTime: 0,
  });
  const notices = query.isError ? [] : query.data || [];
  const unread = notices.filter((n) => !n.readAt);
  function mark(items, destination) {
    run(async () => {
      const ids = items.filter((n) => !n.readAt).map((n) => n.id);
      for (let i = 0; i < ids.length; i += 100)
        await api("/notifications/read" + suffix, "PATCH", {
          ids: ids.slice(i, i + 100),
        });
      if (ids.length) await query.refetch();
      if (destination && dialog.current?.open) {
        dialog.current.close();
        navigate(destination);
      }
    });
  }
  return (
    <>
      <button
        type="button"
        className="icon-button notice-bell"
        aria-label={"Notificações · " + unread.length + " não lidas"}
        onClick={() => {
          dialog.current.showModal();
          query.refetch();
        }}
      >
        <svg
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21a3 3 0 0 0 4 0" />
        </svg>
        {unread.length > 0 && (
          <span>{unread.length > 99 ? "99+" : unread.length}</span>
        )}
      </button>
      <dialog
        ref={dialog}
        className="notice-box"
        aria-labelledby="notice-title"
      >
        <header>
          <h2 id="notice-title">Notificações</h2>
          <button
            type="button"
            aria-label="Fechar notificações"
            onClick={() => dialog.current.close()}
          >
            ×
          </button>
        </header>
        <p>Entrevistas nas próximas 24 horas e novas vagas dos grupos.</p>
        <InterviewAlerts key={user.id} userId={user.id} notices={query.data} />
        {!user.notifications && (
          <button
            type="button"
            onClick={() => {
              dialog.current.close();
              navigate("/perfil/configuracoes");
            }}
          >
            Ativar avisos de grupo no perfil →
          </button>
        )}
        {query.isError ? (
          <button type="button" onClick={() => query.refetch()}>
            Tentar carregar avisos novamente
          </button>
        ) : query.isPending ? (
          <p>Carregando…</p>
        ) : !notices.length ? (
          <p>Nenhuma notificação por enquanto.</p>
        ) : (
          <>
            {unread.length > 0 && (
              <button
                type="button"
                disabled={pending}
                onClick={() => mark(unread)}
              >
                Marcar todas como lidas
              </button>
            )}
            <ul>
              {notices.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    className={n.readAt ? "read" : "unread"}
                    disabled={pending}
                    onClick={() =>
                      mark([n], "/candidaturas/" + n.applicationId)
                    }
                  >
                    <small>
                      {!n.readAt && "● Nova · "}
                      {n.interviewDate ? "Entrevista" : n.groupName}
                    </small>
                    <strong>
                      {n.role} · {n.company}
                    </strong>
                    <span>
                      {n.interviewDate
                        ? new Date(n.interviewDate).toLocaleString("pt-BR", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })
                        : n.ownerName +
                          " compartilhou uma vaga · " +
                          new Date(n.createdAt).toLocaleDateString("pt-BR")}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        {message && <p role="alert">{message}</p>}
      </dialog>
    </>
  );
}
