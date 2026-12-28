import React from "react";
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
            <p>A recuperação por e-mail ainda não está disponível.</p>
          </div>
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
