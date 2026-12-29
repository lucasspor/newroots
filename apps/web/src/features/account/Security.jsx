import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, useAction } from "../../shared/api/index.js";

export function CodeField() {
  return (
    <label>
      Código do autenticador ou de reserva
      <input name="code" autoComplete="one-time-code" maxLength={20} required />
    </label>
  );
}
function Verification({ user, refresh, available }) {
  const { pending, message, run, setMessage } = useAction();
  const [sent, setSent] = useState(false);
  if (user.verified) return <p>✓ E-mail confirmado</p>;
  if (available === false)
    return (
      <p>
        Confirmação de e-mail indisponível. O serviço de envio ainda precisa ser
        configurado.
      </p>
    );
  return (
    <section className="account-settings">
      <strong>E-mail não confirmado</strong>
      <button
        className="outline-action"
        disabled={pending}
        onClick={() =>
          run(async () => {
            await api("/auth/verification", "POST", {});
            setSent(true);
            setMessage("Código enviado. Confira seu e-mail em até 10 minutos.");
          })
        }
      >
        {sent ? "Reenviar código" : "Verificar e-mail"}
      </button>
      {sent && (
        <form
          className="product-form"
          onSubmit={(event) => {
            event.preventDefault();
            const code = event.currentTarget.elements.code.value;
            run(async () => {
              await api("/auth/verification/confirm", "POST", { code });
              await refresh();
            });
          }}
        >
          <label>
            Código do e-mail
            <input
              name="code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              required
              autoComplete="one-time-code"
            />
          </label>
          <button disabled={pending} className="add-application">
            Confirmar e-mail
          </button>
        </form>
      )}
      <small role="status">{message}</small>
    </section>
  );
}
function Factor({ user, refresh, available }) {
  const { pending, message, run, setMessage } = useAction();
  const [secret, setSecret] = useState("");
  const [codes, setCodes] = useState([]);
  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const { factorPassword, code } = Object.fromEntries(new FormData(form));
    const data = { password: factorPassword, code };
    const action = user.twoFactor ? "disable" : secret ? "enable" : "start";
    run(async () => {
      const result = await api("/auth/totp/" + action, "POST", data);
      if (result.secret) {
        setSecret(result.secret);
        return;
      }
      form.reset();
      setSecret("");
      setCodes(result.codes);
      await refresh();
      setMessage(
        action === "enable"
          ? "Segundo fator ativado. Aguarde o próximo código para entrar."
          : "Segundo fator desativado.",
      );
    });
  }
  return (
    <details
      className="account-settings"
      onToggle={(e) => {
        if (!e.currentTarget.open) {
          setSecret("");
          e.currentTarget.querySelector("form")?.reset();
        }
      }}
    >
      <summary>
        Autenticação em duas etapas · {user.twoFactor ? "ativa" : "inativa"}
      </summary>
      {!available && !user.twoFactor ? (
        <p>O administrador precisa configurar TOTP_KEY.</p>
      ) : codes.length ? (
        <div>
          <p>
            Guarde estes códigos de uso único em local seguro. Eles só aparecem
            agora.
          </p>
          {codes.map((c) => (
            <code key={c}>{c}</code>
          ))}
          <button className="outline-action" onClick={() => setCodes([])}>
            Guardei os códigos
          </button>
        </div>
      ) : (
        <form className="product-form" onSubmit={submit}>
          <small>
            Use um aplicativo autenticador. Ao alterar esta opção, as outras
            sessões serão encerradas.
          </small>
          <label>
            Senha atual
            <input
              name="factorPassword"
              type="password"
              required
              autoComplete="current-password"
            />
          </label>
          {secret && (
            <div>
              Adicione uma chave manual no autenticador com o nome Newroots.
              Escolha código por tempo, 6 dígitos e 30 segundos. Confirme em até
              10 minutos.<code>{secret}</code>
            </div>
          )}
          {(secret || user.twoFactor) && <CodeField />}
          <button className="add-application" disabled={pending}>
            {user.twoFactor
              ? "Desativar segundo fator"
              : secret
                ? "Confirmar ativação"
                : "Gerar chave"}
          </button>
        </form>
      )}
      <small role="status">{message}</small>
    </details>
  );
}
const date = (value) =>
  new Date(value).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
export function Security({ user }) {
  const client = useQueryClient();
  const { pending, run, message } = useAction();
  const query = useQuery({
    queryKey: ["workspace", user.id, "security"],
    queryFn: ({ signal }) => api("/auth/security", "GET", undefined, signal),
    gcTime: 0,
  });
  const refresh = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: ["session"] }),
      query.refetch(),
    ]);
  const { sessions = [], events = [], available } = query.data || {};
  return (
    <div className="security-panel">
      <Verification
        user={user}
        refresh={refresh}
        available={query.data?.emailAvailable}
      />
      {query.isError ? (
        <button className="outline-action" onClick={() => query.refetch()}>
          Recarregar segurança
        </button>
      ) : (
        <>
          {user.hasPassword && (
            <Factor user={user} refresh={refresh} available={available} />
          )}
          <details className="account-settings">
            <summary>Sessões ativas ({sessions.length})</summary>
            {sessions.map((session) => (
              <div key={session.id} className="access-row">
                <strong>
                  {session.current ? "Esta sessão" : "Outra sessão"}
                </strong>
                <small>
                  Início · {date(session.startedAt)}
                  <br />
                  Expira · {date(session.expiresAt)}
                </small>
                {!session.current && (
                  <button
                    disabled={pending}
                    className="secondary-action"
                    onClick={() =>
                      run(async () => {
                        await api("/auth/sessions/" + session.id, "DELETE", {});
                        await query.refetch();
                      })
                    }
                  >
                    Encerrar sessão
                  </button>
                )}
              </div>
            ))}
          </details>
          <details className="account-settings">
            <summary>Atividade de segurança</summary>
            {events.map((event, i) => (
              <div key={i} className="access-row">
                {event.event}
                <small>{date(event.date)}</small>
              </div>
            ))}
          </details>
        </>
      )}
      <button
        className="outline-action"
        disabled={pending}
        onClick={() =>
          run(async () => {
            const data = await api("/auth/export");
            const link = document.createElement("a");
            link.href = URL.createObjectURL(
              new Blob([JSON.stringify(data, null, 2)], {
                type: "application/json",
              }),
            );
            link.download = "newroots.json";
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 3000);
          })
        }
      >
        Baixar meus dados · JSON ↓
      </button>
      <small role="status">{message}</small>
      <p>
        <a href="/privacidade.html" target="_blank" rel="noreferrer">
          Privacidade
        </a>{" "}
        ·{" "}
        <a href="/termos.html" target="_blank" rel="noreferrer">
          Termos de uso
        </a>
      </p>
    </div>
  );
}
