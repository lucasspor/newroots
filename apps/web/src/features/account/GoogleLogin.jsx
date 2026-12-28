import React, { useEffect, useRef, useState } from "react";
import { api } from "../../shared/api/index.js";

let scriptReady;
function loadGoogle() {
  if (!scriptReady)
    scriptReady = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      const fail = () => {
        scriptReady = null;
        reject(Error("Não foi possível carregar o Google."));
      };
      const timeout = setTimeout(() => {
        script.remove();
        fail();
      }, 15000);
      script.onerror = () => {
        clearTimeout(timeout);
        fail();
      };
      script.onload = () => {
        clearTimeout(timeout);
        const google = window.google?.accounts?.id;
        if (google) resolve(google);
        else fail();
      };
      document.head.appendChild(script);
    });
  return scriptReady;
}

export function GoogleLogin({ onAuth, onConfirm }) {
  const container = useRef();
  const [message, setMessage] = useState("");
  const [attempt, setAttempt] = useState(0);
  const callback = useRef();
  callback.current = async (credential) => {
    if (onConfirm) return onConfirm(credential);
    onAuth(await api("/auth/google", "POST", { credential }));
  };
  useEffect(() => {
    let active = true;
    async function setup() {
      const { clientId, nonce } = await api("/auth/google/config");
      if (!active) return;
      if (!clientId) {
        if (onConfirm) setMessage("Login Google ainda não configurado.");
        return;
      }
      const google = await loadGoogle();
      if (!active) return;
      google.initialize({
        client_id: clientId,
        nonce,
        auto_select: false,
        callback: async ({ credential }) => {
          if (!active) return;
          try {
            await callback.current(credential);
          } catch (error) {
            if (active)
              setMessage(
                error.status === 409 && !onConfirm
                  ? "Já existe uma conta com este e-mail. Entre com a senha ou use a recuperação de acesso."
                  : error.message,
              );
          }
        },
      });
      google.renderButton(container.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        locale: "pt_BR",
        text: "continue_with",
      });
    }
    setup().catch((error) => {
      if (active) setMessage(error.message);
    });
    return () => {
      active = false;
    };
  }, [attempt]);
  return (
    <div className="google-login">
      <div key={attempt} ref={container} hidden={Boolean(message)} />
      {message && (
        <p role="alert">
          {message}{" "}
          <button
            type="button"
            className="secondary-action"
            onClick={() => {
              setMessage("");
              setAttempt(attempt + 1);
            }}
          >
            Tentar novamente
          </button>
        </p>
      )}
    </div>
  );
}
