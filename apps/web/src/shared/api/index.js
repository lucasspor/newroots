import { useState, useRef } from "react";

export async function api(path, method = "GET", body, signal) {
  let response;
  try {
    response = await fetch("/api" + path, {
      method,
      signal,
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw Error("Sem conexão com o servidor. Tente novamente.");
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (response.status === 401 && path === "/auth/me" && method === "GET")
    return null;
  if (response.status === 401 && path !== "/auth/login")
    window.dispatchEvent(new Event("session-ended"));
  if (!response.ok || !data)
    throw Object.assign(
      Error(data?.error || "Serviço indisponível. Tente novamente."),
      { status: response.status },
    );
  return data;
}

export function useAction() {
  const lock = useRef(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  async function run(action) {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    setMessage("");
    try {
      await action();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setPending(false);
      lock.current = false;
    }
  }
  return { pending, message, setMessage, run };
}
