import { useQuery } from "@tanstack/react-query";
import { NewPassword } from "../../../features/account/index.jsx";
import { api, useAction } from "../../../shared/api/index.js";
import React, { useState } from "react";
import {
  Brand,
  WelcomePanel,
  Footer,
} from "../../../widgets/auth-layout/index.js";

export function RecoveryPage({ navigate }) {
  const [{ fragment, revision }, refresh] = React.useReducer(
    (state) => ({ fragment: location.hash, revision: state.revision + 1 }),
    { fragment: location.hash, revision: 0 },
  );
  React.useEffect(() => {
    const update = () => refresh();
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const token = new URLSearchParams(fragment.slice(1)).get("token");
  return (
    <main className="login-layout">
      <WelcomePanel navigate={navigate} />
      <section className="form-panel" aria-labelledby="recovery-title">
        <Brand navigate={navigate} mobile />
        <div className="form-content">
          <div className="form-heading">
            <div className="welcome-back">RECUPERAÇÃO DE ACESSO</div>
            <h2 id="recovery-title">Redefina sua senha</h2>
          </div>
          {token !== null ? (
            <ResetForm key={revision} token={token} />
          ) : (
            <RequestForm />
          )}
          <p className="signup-prompt">
            <a
              href="/"
              onClick={(event) => {
                event.preventDefault();
                window.location.replace("/");
              }}
            >
              ← Voltar para entrar
            </a>
          </p>
        </div>
        <Footer />
      </section>
    </main>
  );
}

function ResetForm({ token }) {
  const { message, run, pending } = useAction();
  const [done, setDone] = useState(false);
  const [expired, setExpired] = useState(!/^[a-f0-9]{64}$/.test(token));
  function submit(event) {
    event.preventDefault();
    const { password, repeat } = Object.fromEntries(
      new FormData(event.currentTarget),
    );
    run(async () => {
      if (password !== repeat) throw Error("As senhas não coincidem.");
      try {
        await api("/auth/reset-password", "POST", { token, password });
      } catch (error) {
        if (error.status === 400) {
          setExpired(true);
          return;
        }
        throw error;
      }
      history.replaceState({}, "", location.pathname);
      setDone(true);
    });
  }
  if (done)
    return <p role="status">Senha redefinida. Entre com sua nova senha.</p>;
  if (expired)
    return (
      <div className="product-form">
        <p role="alert">Link inválido ou vencido.</p>
        <a href="/recuperar-senha">Pedir outro link</a>
      </div>
    );
  return (
    <form className="product-form" onSubmit={submit}>
      <NewPassword />
      <span className="form-message" role="status">
        {message}
      </span>
      <button className="submit-button" disabled={pending}>
        Redefinir senha
      </button>
    </form>
  );
}

function RequestForm() {
  const config = useQuery({
    queryKey: ["recovery-config"],
    queryFn: ({ signal }) =>
      api("/auth/recovery/config", "GET", undefined, signal),
  });
  const { message, run, pending, setMessage } = useAction();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(0);
  const [seconds, setSeconds] = useState(0);
  React.useEffect(() => {
    if (!sent) return;
    const until = sent + 60000;
    setSeconds(60);
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setSeconds(left);
      if (!left) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [sent]);
  function submit(event) {
    event.preventDefault();
    if (seconds) return;
    run(async () => {
      await api("/auth/forgot-password", "POST", { email });
      setSent(Date.now());
      setSeconds(60);
    });
  }
  if (config.isPending)
    return <p role="status">Verificando disponibilidade…</p>;
  if (!config.data?.enabled || config.isError)
    return (
      <div className="product-form">
        <p role="status">
          A recuperação por e-mail está indisponível no momento.
        </p>
        <button
          className="secondary-action"
          disabled={config.isFetching}
          onClick={() => config.refetch()}
        >
          Tentar novamente
        </button>
      </div>
    );
  return (
    <form className="product-form" onSubmit={submit}>
      {sent ? (
        <p role="status">
          Se houver uma conta com senha para <strong>{email}</strong>, você
          receberá um link válido por 30 minutos. Confira também a pasta de
          spam.
        </p>
      ) : (
        <label>
          E-mail
          <input
            required
            type="email"
            name="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
      )}
      {message && (
        <span className="form-message" role="alert">
          {message}
        </span>
      )}
      <button className="submit-button" disabled={pending || seconds > 0}>
        {pending
          ? "Enviando…"
          : seconds
            ? `Reenviar em ${seconds}s`
            : sent
              ? "Reenviar link"
              : "Enviar link"}
      </button>
      {sent && (
        <button
          type="button"
          className="secondary-action"
          disabled={pending}
          onClick={() => {
            setSent(0);
            setSeconds(0);
            setMessage("");
          }}
        >
          Corrigir e-mail
        </button>
      )}
    </form>
  );
}
