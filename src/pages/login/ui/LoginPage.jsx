import React, { useState } from "react";
import { Brand, WelcomePanel, GoogleButton, MailIcon, LockIcon, EyeButton, Footer } from "../../../widgets/auth-layout/index.js";

const signupPath = "/criar-conta";

export function LoginPage({ navigate }) {
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [visible, setVisible] = useState(false);
  const submit = (event) => {
    event.preventDefault();
    setSuccess(false);
    const form = event.currentTarget;
    if (!form.email.validity.valid) {
      setMessage("Digite um e-mail válido para continuar.");
      form.email.focus();
      return;
    }
    if (form.password.value.length < 6) {
      setMessage("Sua senha precisa ter pelo menos 6 caracteres.");
      form.password.focus();
      return;
    }
    navigate("/inicio");
  };
  return (
    <main className="login-layout">
      <WelcomePanel navigate={navigate} />
      <section className="form-panel" aria-labelledby="login-title">
        <Brand navigate={navigate} mobile />
        <div className="form-content">
          <div className="form-heading">
            <div className="welcome-back">QUE BOM TER VOCÊ AQUI</div>
            <h2 id="login-title">Entre na sua conta</h2>
            <p>Acesse sua rede e continue de onde parou.</p>
          </div>
          <GoogleButton
            onClick={() => {
              setSuccess(false);
              setMessage(
                "O acesso com Google será conectado na próxima etapa.",
              );
            }}
          >
            Continuar com Google
          </GoogleButton>
          <div className="divider">
            <span />
            <small>ou entre com seu e-mail</small>
            <span />
          </div>
          <form onSubmit={submit} noValidate>
            <label htmlFor="email">E-mail</label>
            <div className="input-wrap">
              <MailIcon />
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="voce@exemplo.com"
                required
              />
            </div>
            <div className="password-label">
              <label htmlFor="password">Senha</label>
              <a
                href="/recuperar-senha"
                onClick={(event) => {
                  event.preventDefault();
                  navigate("/recuperar-senha");
                }}
              >
                Esqueceu a senha?
              </a>
            </div>
            <div className="input-wrap">
              <LockIcon />
              <input
                id="password"
                name="password"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Digite sua senha"
                required
                minLength="6"
              />
              <EyeButton
                visible={visible}
                onClick={() => setVisible(!visible)}
              />
            </div>
            <div
              className={`form-message${success ? " success" : ""}`}
              role="status"
              aria-live="polite"
            >
              {message}
            </div>
            <button className="submit-button" type="submit">
              Entrar <span aria-hidden="true">→</span>
            </button>
          </form>
          <p className="signup-prompt">
            Ainda não tem uma conta?{" "}
            <a
              href={signupPath}
              onClick={(event) => {
                event.preventDefault();
                navigate(signupPath);
              }}
            >
              Criar conta
            </a>
          </p>
        </div>
        <Footer />
      </section>
    </main>
  );
}
