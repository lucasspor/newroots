import { NewPassword } from "../../../features/account/index.jsx";
import { api, useAction } from "../../../shared/api/index.js";
import React, { useState } from "react";
import {
  Brand,
  WelcomePanel,
  Footer,
} from "../../../widgets/auth-layout/index.js";

export function RecoveryPage({ navigate }) {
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
          <ResetForm />
          <p className="signup-prompt">
            <a
              href="/"
              onClick={(event) => {
                event.preventDefault();
                navigate("/");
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

function ResetForm() {
  const { message, run, pending } = useAction();
  const [done, setDone] = useState(false);
  function submit(e) {
    e.preventDefault();
    const { login, recoveryCode, password, repeat } = Object.fromEntries(
      new FormData(e.currentTarget),
    );
    run(async () => {
      if (password !== repeat) throw Error("As senhas não coincidem.");
      await api("/auth/reset-password", "POST", {
        login,
        recoveryCode,
        password,
      });
      setDone(true);
    });
  }
  if (done)
    return (
      <p role="status">
        Senha redefinida. Entre com a nova senha. O código usado foi invalidado.
      </p>
    );
  return (
    <form className="product-form" onSubmit={submit}>
      <p>
        Use um dos códigos salvos no cadastro ou no perfil. Se ativou o segundo
        fator, ainda precisará dele para entrar.
      </p>
      <label>
        Nickname ou e-mail
        <input
          name="login"
          autoComplete="username"
          autoCapitalize="none"
          required
        />
      </label>
      <label>
        Código de recuperação da senha
        <input
          name="recoveryCode"
          required
          autoComplete="off"
          maxLength={80}
          spellCheck={false}
        />
      </label>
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
