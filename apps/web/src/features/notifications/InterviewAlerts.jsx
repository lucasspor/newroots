import React, { useEffect, useState } from "react";

export function InterviewAlerts({ userId, notices }) {
  const key = "newroots:interviews:" + userId;
  const supported = window.isSecureContext && "Notification" in window;
  const [enabled, setEnabled] = useState(() => {
    try {
      return (
        supported &&
        Notification.permission === "granted" &&
        localStorage.getItem(key) === "on"
      );
    } catch {
      return false;
    }
  });
  const [message, setMessage] = useState("");
  async function toggle() {
    try {
      if (enabled) {
        localStorage.removeItem(key);
        setEnabled(false);
        setMessage("");
        return;
      }
      if ((await Notification.requestPermission()) !== "granted") {
        setMessage(
          "Permita notificações nas configurações do navegador para ativar.",
        );
        return;
      }
      localStorage.setItem(key, "on");
      setEnabled(true);
      setMessage("");
    } catch {
      setMessage(
        "Este navegador não permite ativar lembretes. Consulte os avisos aqui.",
      );
    }
  }
  useEffect(() => {
    if (!enabled || !supported || !notices) return;
    try {
      if (
        Notification.permission !== "granted" ||
        localStorage.getItem(key) !== "on"
      ) {
        setEnabled(false);
        return;
      }
      const sent = new Set(
        JSON.parse(localStorage.getItem(key + ":seen") || "[]"),
      );
      for (const n of notices) {
        if (n.readAt || !n.interviewDate || sent.has(n.id)) continue;
        const alert = new Notification("Newroots", {
          body: "Você tem uma entrevista nas próximas 24 horas. Confira sua agenda.",
          tag: "interview-" + n.id,
        });
        alert.onclick = () => {
          window.focus();
          alert.close();
        };
        sent.add(n.id);
        localStorage.setItem(
          key + ":seen",
          JSON.stringify([...sent].slice(-500)),
        );
      }
    } catch {
      setEnabled(false);
      setMessage(
        "Lembretes do navegador indisponíveis. Os avisos continuam nesta central.",
      );
    }
  }, [enabled, key, notices, supported]);
  if (!supported)
    return (
      <small>
        Os lembretes do navegador exigem HTTPS ou acesso local em um navegador
        compatível.
      </small>
    );
  return (
    <div>
      <button type="button" onClick={toggle}>
        {enabled ? "Desativar" : "Ativar"} lembretes neste navegador
      </button>
      <small role="status">
        {message || "Funciona enquanto o Newroots estiver aberto."}
      </small>
    </div>
  );
}
