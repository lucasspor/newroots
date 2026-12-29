import { PasswordCodes } from "../../../features/account/PasswordCodes.jsx";
import { api, useAction } from "../../../shared/api/index.js";
import React, { useState } from "react";
import {
  Brand,
  WelcomePanel,
  PersonIcon,
  LockIcon,
  EyeButton,
  Footer,
} from "../../../widgets/auth-layout/index.js";
import "./cadastro.css";

export function SignupPage({ navigate, onAuth }) {
  const { message, setMessage, pending, run } = useAction();

  const [created, setCreated] = useState(null);
  const [visible, setVisible] = useState(false);
  const submit = (event) => {
    event.preventDefault();

    const form = event.currentTarget;
    const name = form.elements.namedItem("name");
    const nickname = form.elements.namedItem("nickname");
    const password = form.elements.namedItem("password");
    const confirmPassword = form.elements.namedItem("confirmPassword");
    const terms = form.elements.namedItem("terms");
    if (name.value.trim().length < 2) {
      setMessage("Digite seu nome para continuar.");
      name.focus();
    } else if (!/^@?[a-z0-9_]{3,24}$/i.test(nickname.value.trim())) {
      setMessage("Use de 3 a 24 letras sem acento, números ou _.");
      nickname.focus();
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
          nickname: data.get("nickname"),
          password: data.get("password"),
        };
        if (data.has("name")) body.name = data.get("name");
        setCreated(await api("/auth/register", "POST", body));
      });
  };
  return (
    <main className="login-layout">
      <WelcomePanel signup navigate={navigate} />
      <section className="form-panel" aria-label="Cadastro">
        <Brand navigate={navigate} mobile />
        <div className="form-content signup-content">
          {created ? (
            <PasswordCodes
              codes={created.codes}
              done={() => onAuth(created.user)}
            />
          ) : (
            <>
              <div className="form-heading">
                <div className="welcome-back">BEM-VINDO AO NEWROOTS</div>
                <h2 id="signup-title">Crie sua conta</h2>
                <p>Comece a planejar seus próximos passos.</p>
              </div>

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
                <label htmlFor="signup-nickname">Nickname</label>
                <div className="input-wrap">
                  <PersonIcon />
                  <input
                    id="signup-nickname"
                    name="nickname"
                    type="text"
                    maxLength={25}
                    autoCapitalize="none"
                    autoComplete="username"
                    placeholder="@seu_nome"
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
                    <a
                      href="/privacidade.html"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Política de privacidade
                    </a>
                    .
                  </span>
                </label>
                <div className="form-message" role="status" aria-live="polite">
                  {message}
                </div>
                <button
                  disabled={pending}
                  className="submit-button"
                  type="submit"
                >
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
            </>
          )}
        </div>
        <Footer />
      </section>
    </main>
  );
}
