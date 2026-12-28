import React, { useEffect, useRef, useState } from "react";
import { api } from "../../shared/api/index.js";

let scriptReady;
function loadGoogle() {
  if (!scriptReady)
    scriptReady = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = () => resolve(window.google.accounts.id);
      script.onerror = () => {
        scriptReady = null;
        reject(Error("Não foi possível carregar o Google."));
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
            if (active) setMessage(error.message);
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
