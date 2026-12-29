import React from "react";
import "./passwordCodes.css";
export function PasswordCodes({ codes, done }) {
  return (
    <section className="password-codes">
      <h2>Guarde seus códigos</h2>
      <p>
        Use um código para redefinir a senha. Cada um funciona uma vez.
        Guarde-os em um lugar privado, separado do seu autenticador.
      </p>
      <ul>
        {codes.map((code) => (
          <li key={code}>
            <code>{code}</code>
          </li>
        ))}
      </ul>
      <p>Esta lista aparece só agora. Você pode substituí-la no perfil.</p>
      <a
        download="newroots-codigos.txt"
        href={
          "data:text/plain;charset=utf-8," +
          encodeURIComponent(
            "Newroots — códigos de recuperação de senha\n\n" + codes.join("\n"),
          )
        }
      >
        Baixar códigos (.txt)
      </a>
      <button className="submit-button" type="button" onClick={done}>
        Já guardei os códigos →
      </button>
    </section>
  );
}
