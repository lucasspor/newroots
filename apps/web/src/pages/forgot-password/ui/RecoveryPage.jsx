import React, { useState } from "react";
import { Brand, WelcomePanel, MailIcon, Footer } from "../../../widgets/auth-layout/index.js";

export function RecoveryPage({ navigate }) {
  const [message, setMessage] = useState("");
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
              Informe seu e-mail e enviaremos as instruções para recuperar o
              acesso.
            </p>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setMessage(
                "Se o e-mail estiver cadastrado, as instruções serão enviadas.",
              );
            }}
          >
            <label htmlFor="recovery-email">E-mail</label>
            <div className="input-wrap">
              <MailIcon />
              <input
                id="recovery-email"
                type="email"
                placeholder="voce@exemplo.com"
                required
              />
            </div>
            <div className="form-message success">{message}</div>
            <button className="submit-button" type="submit">
              Enviar instruções <span>→</span>
            </button>
          </form>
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
