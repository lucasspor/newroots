import React, { useSyncExternalStore } from "react";
function subscribe(update) {
  window.addEventListener("themechange", update);
  return () => window.removeEventListener("themechange", update);
}
export function ThemePicker() {
  const choice = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.preference,
  );
  return (
    <select
      aria-label="Tema"
      className="theme-picker"
      title="Tema da interface"
      value={choice}
      onChange={(e) =>
        window.dispatchEvent(
          new CustomEvent("choose-theme", { detail: e.target.value }),
        )
      }
    >
      <option value="auto">Automático</option>
      <option value="light">Claro</option>
      <option value="dark">Escuro</option>
    </select>
  );
}
