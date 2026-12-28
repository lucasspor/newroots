import { NewPassword } from "../../../features/account/index.jsx";
import { api, useAction } from "../../../shared/api/index.js";
import React, { useState } from "react";
import {
  Brand,
  WelcomePanel,
  Footer,
} from "../../../widgets/auth-layout/index.js";

export function RecoveryPage({ navigate }) {
  const getToken = () =>
    new URLSearchParams(location.hash.slice(1)).get("token");
  const [token, setToken] = useState(getToken);
  React.useEffect(() => {
    const update = () => {
      setToken(getToken());
      setDone(false);
    };
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const { message, run, pending } = useAction();
  const [done, setDone] = useState(false);
  function submit(event) {
    event.preventDefault();
    const { email, password, repeat } = Object.fromEntries(
      new FormData(event.currentTarget),
    );
    run(async () => {
      if (token && password !== repeat) throw Error("As senhas não coincidem.");
      if (token) {
        await api("/auth/reset-password", "POST", { token, password });
        history.replaceState({}, "", location.pathname);
      } else await api("/auth/forgot-password", "POST", { email });
      setDone(true);
    });
  }
  return (
    <main className="login-layout">
      <WelcomePanel navigate={navigate} />
      <section className="form-panel" aria-labelledby="recovery-title">
        <Brand navigate={navigate} mobile />
        <div className="form-content">
          <div className="form-heading">
            <div className="welcome-back">RECUPERAÇÃO DE ACESSO</div>
            <h2 id="recovery-title">Redefina sua senha</h2>
            <p>
              {done
                ? token
                  ? "Senha redefinida. Entre com sua nova senha."
                  : "Se houver uma conta com senha, você receberá um link válido por 30 minutos. Para contas Google, use o botão do Google."
                : token
                  ? "Escolha uma nova senha para sua conta."
                  : "Digite seu e-mail para receber o link de recuperação."}
            </p>
          </div>
          {!done && (
            <form className="product-form" onSubmit={submit}>
              {token ? (
                <NewPassword />
              ) : (
                <label>
                  E-mail
                  <input
                    required
                    type="email"
                    name="email"
                    autoComplete="email"
                  />
                </label>
              )}
              <span className="form-message" role="status">
                {message}
              </span>
              <button className="submit-button" disabled={pending}>
                {token ? "Redefinir senha" : "Enviar link"}
              </button>
              {token && message && (
                <a href="/recuperar-senha">Pedir outro link</a>
              )}
            </form>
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
