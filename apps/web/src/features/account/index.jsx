import { CodeField } from "./Security.jsx";

import React from "react";
import { api, useAction } from "../../shared/api/index.js";
export function NewPassword() {
  return (
    <>
      <label>
        Nova senha
        <input
          required
          type="password"
          name="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          placeholder="Pelo menos 8 caracteres"
        />
      </label>
      <label>
        Confirme a nova senha
        <input
          required
          type="password"
          name="repeat"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
        />
      </label>
    </>
  );
}
export function Account({ user, groups, onLogout }) {
  const { run, pending, message } = useAction();
  if (!user.hasPassword)
    return (
      <p>
        Para migrar esta conta, peça um código de recuperação ao responsável
        pelo servidor.
      </p>
    );
  function change(event) {
    event.preventDefault();
    const { currentPassword, password, repeat, code } = Object.fromEntries(
      new FormData(event.currentTarget),
    );
    run(async () => {
      if (password !== repeat) throw Error("As senhas não coincidem.");
      await api("/auth/password", "PATCH", { currentPassword, password, code });
      onLogout();
    });
  }
  return (
    <>
      {user.hasPassword && (
        <details className="account-settings">
          <summary>Alterar senha</summary>
          <form className="product-form" onSubmit={change}>
            <label>
              Senha atual
              <input
                type="password"
                name="currentPassword"
                required
                autoComplete="current-password"
                minLength={8}
                maxLength={128}
              />
            </label>
            <NewPassword />
            {user.twoFactor && <CodeField />}
            <small>
              Você precisará entrar novamente em todos os dispositivos.
            </small>
            <span role="status">{message}</span>
            <button disabled={pending} className="add-application">
              Alterar senha e sair
            </button>
          </form>
        </details>
      )}
      <DeleteAccount user={user} groups={groups} onLogout={onLogout} />
    </>
  );
}

function DeleteAccount({ user, groups, onLogout }) {
  const { pending, message, run } = useAction();

  const owned = groups.filter((g) => g.role === "owner");
  async function remove(body) {
    await api("/auth/me", "DELETE", body);
    onLogout();
  }
  function submit(event) {
    event.preventDefault();
    const { password, confirmation, code, ...transfers } = Object.fromEntries(
      new FormData(event.currentTarget),
    );
    const body = { password, confirmation, code, transfers };
    run(() => remove(body));
  }
  return (
    <details className="account-settings">
      <summary>Excluir minha conta</summary>
      <form className="product-form" onSubmit={submit}>
        {" "}
        <small>
          Esta ação é permanente. Seu perfil e suas candidaturas serão apagados.
          Você sairá de todos os grupos. Grupos que só têm você serão excluídos.
        </small>
        {owned
          .filter((g) => g.members > 1)
          .map((g) => (
            <label key={g.id}>
              Novo responsável por {g.name}
              <select name={g.id} required defaultValue="">
                <option value="">Escolha um membro</option>
                {g.people
                  .filter((p) => p.id !== user.id)
                  .map((p) => (
                    <option value={p.id} key={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </label>
          ))}
        {user.hasPassword && (
          <label>
            Confirme sua senha
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              minLength={8}
              maxLength={128}
            />
          </label>
        )}
        {user.twoFactor && <CodeField />}
        <label>
          Digite EXCLUIR para confirmar
          <input
            name="confirmation"
            required
            pattern="EXCLUIR"
            autoComplete="off"
          />
        </label>
        <span role="alert">{message}</span>
        <button
          disabled={pending}
          className="add-application"
          style={{ background: "#9f3434", color: "white" }}
        >
          Excluir definitivamente
        </button>{" "}
      </form>
    </details>
  );
}
