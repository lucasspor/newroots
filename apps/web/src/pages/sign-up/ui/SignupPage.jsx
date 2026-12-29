import { GoogleLogin } from "../../../features/account/GoogleLogin.jsx";
import { api, useAction } from "../../../shared/api/index.js";
import React, { useState } from "react";
import {
  Brand,
  WelcomePanel,
  MailIcon,
  PersonIcon,
  LockIcon,
  EyeButton,
  Footer,
} from "../../../widgets/auth-layout/index.js";
import "./cadastro.css";

export function SignupPage({ navigate, onAuth }) {
  const { message, setMessage, pending, run } = useAction();

  const [visible, setVisible] = useState(false);
  const submit = (event) => {
    event.preventDefault();

    const form = event.currentTarget;
    const name = form.elements.namedItem("name");
    const email = form.elements.namedItem("email");
    const password = form.elements.namedItem("password");
    const confirmPassword = form.elements.namedItem("confirmPassword");
    const terms = form.elements.namedItem("terms");
    if (name.value.trim().length < 2) {
      setMessage("Digite seu nome para continuar.");
      name.focus();
    } else if (!email.validity.valid) {
      setMessage("Digite um e-mail válido para continuar.");
      email.focus();
    } else if (password.value.length < 8) {
      setMessage("Sua senha precisa ter pelo menos 8 caracteres.");
      password.focus();
    } else if (password.value !== confirmPassword.value) {
      setMessage("As senhas não são iguais. Confira e tente novamente.");
      confirmPassword.focus();
    } else if (!terms.checked) {
      setMessage("Aceite os termos para criar sua conta.");
      terms.focus();
    } else
      run(async () => {
        const data = new FormData(form);
        const body = {
          email: data.get("email"),
          password: data.get("password"),
        };
        if (data.has("name")) body.name = data.get("name");
        onAuth(await api("/auth/register", "POST", body));
      });
  };
  return (
    <main className="login-layout">
      <WelcomePanel signup navigate={navigate} />
      <section className="form-panel" aria-labelledby="signup-title">
        <Brand navigate={navigate} mobile />
        <div className="form-content signup-content">
          <div className="form-heading">
            <div className="welcome-back">BEM-VINDO AO NEWROOTS</div>
            <h2 id="signup-title">Crie sua conta</h2>
            <p>Comece a planejar seus próximos passos.</p>
          </div>
          <GoogleLogin onAuth={onAuth} />
          <form onSubmit={submit} noValidate>
            <label htmlFor="full-name">Nome</label>
            <div className="input-wrap">
              <PersonIcon />
              <input
                id="full-name"
                name="name"
                maxLength={100}
                type="text"
                autoComplete="name"
                placeholder="Como podemos te chamar?"
                required
              />
            </div>
            <label htmlFor="signup-email">E-mail</label>
            <div className="input-wrap">
              <MailIcon />
              <input
                id="signup-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="voce@exemplo.com"
                required
              />
            </div>
            <label htmlFor="signup-password">Senha</label>
            <div className="input-wrap">
              <LockIcon />
              <input
                id="signup-password"
                name="password"
                type={visible ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Pelo menos 8 caracteres"
                required
                minLength="8"
                maxLength={128}
              />
              <EyeButton
                visible={visible}
                onClick={() => setVisible(!visible)}
              />
            </div>
            <label htmlFor="confirm-password">Confirme sua senha</label>
            <div className="input-wrap">
              <LockIcon confirmed />
              <input
                id="confirm-password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                placeholder="Digite a senha novamente"
                required
                minLength="8"
                maxLength={128}
              />
            </div>
            <label className="terms-check">
              <input name="terms" type="checkbox" required />
              <span>
                Concordo com os{" "}
                <a href="/termos.html" target="_blank" rel="noreferrer">
                  Termos de uso
                </a>{" "}
                e a{" "}
                <a href="/privacidade.html" target="_blank" rel="noreferrer">
                  Política de privacidade
                </a>
                .
              </span>
            </label>
            <div className="form-message" role="status" aria-live="polite">
              {message}
            </div>
            <button disabled={pending} className="submit-button" type="submit">
              Criar minha conta <span aria-hidden="true">→</span>
            </button>
          </form>
          <p className="signup-prompt">
            Já tem uma conta?{" "}
            <a
              href="/"
              onClick={(event) => {
                event.preventDefault();
                navigate("/");
              }}
            >
              Entrar
            </a>
          </p>
        </div>
        <Footer />
      </section>
    </main>
  );
}
