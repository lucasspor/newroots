import React, { useState } from "react";
import { Brand, WelcomePanel, GoogleButton, MailIcon, PersonIcon, LockIcon, EyeButton, Footer } from "../../../widgets/auth-layout/index.js";
import "./cadastro.css";

export function SignupPage({ navigate }) {
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [visible, setVisible] = useState(false);
  const submit = (event) => {
    event.preventDefault();
    setSuccess(false);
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
    } else navigate("/inicio");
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
          <GoogleButton
            onClick={() => {
              setSuccess(false);
              setMessage(
                "O cadastro com Google será conectado na próxima etapa.",
              );
            }}
          >
            Continuar com Google
          </GoogleButton>
          <div className="divider">
            <span />
            <small>ou crie com seu e-mail</small>
            <span />
          </div>
          <form onSubmit={submit} noValidate>
            <label htmlFor="full-name">Nome</label>
            <div className="input-wrap">
              <PersonIcon />
              <input
                id="full-name"
                name="name"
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
              />
            </div>
            <label className="terms-check">
              <input name="terms" type="checkbox" required />
              <span>
                Concordo com os <a href="#termos">Termos de uso</a> e a{" "}
                <a href="#privacidade">Política de privacidade</a>.
              </span>
            </label>
            <div
              className={`form-message${success ? " success" : ""}`}
              role="status"
              aria-live="polite"
            >
              {message}
            </div>
            <button className="submit-button" type="submit">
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
