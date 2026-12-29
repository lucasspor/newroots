import { GoogleLogin } from "../../../features/account/GoogleLogin.jsx";
import { api, useAction } from "../../../shared/api/index.js";
import React, { useState } from "react";
import {
  Brand,
  WelcomePanel,
  MailIcon,
  LockIcon,
  EyeButton,
  Footer,
} from "../../../widgets/auth-layout/index.js";

const signupPath = "/criar-conta";

export function LoginPage({ navigate, onAuth }) {
  const { message, setMessage, pending, run } = useAction();

  const [second, setSecond] = useState(false);
  const [visible, setVisible] = useState(false);
  const submit = (event) => {
    event.preventDefault();

    const form = event.currentTarget;
    if (!form.email.validity.valid) {
      setMessage("Digite um e-mail válido para continuar.");
      form.email.focus();
      return;
    }
    if (form.password.value.length < 8) {
      setMessage("Sua senha precisa ter pelo menos 8 caracteres.");
      form.password.focus();
      return;
    }
    run(async () => {
      const data = new FormData(form);
      const body = { email: data.get("email"), password: data.get("password") };
      if (data.has("name")) body.name = data.get("name");
      if (second) body.code = data.get("code").trim();
      try {
        onAuth(await api("/auth/login", "POST", body));
      } catch (error) {
        if (error.status === 428) setSecond(true);
        throw error;
      }
    });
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
          <GoogleLogin onAuth={onAuth} />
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
                minLength="8"
                maxLength={128}
              />
              <EyeButton
                visible={visible}
                onClick={() => setVisible(!visible)}
              />
            </div>
            {second && (
              <>
                <label htmlFor="signin-code">
                  Código do autenticador ou de reserva
                </label>
                <div className="input-wrap">
                  <input
                    id="signin-code"
                    name="code"
                    autoFocus
                    autoComplete="one-time-code"
                    maxLength={20}
                  />
                </div>
              </>
            )}
            <div className="form-message" role="status" aria-live="polite">
              {message}
            </div>
            <button disabled={pending} className="submit-button" type="submit">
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
