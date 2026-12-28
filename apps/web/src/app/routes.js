export function getCurrentPage() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  if (path === "/criar-conta") return "signup";
  if (path === "/inicio") return "dashboard";
  if (path === "/recuperar-senha") return "recovery";
  if (path === "/candidaturas") return "applications";
  if (path === "/candidaturas/nova") return "applicationNew";
  if (path.startsWith("/candidaturas/")) return "applicationDetail";
  if (path === "/jornada") return "journey";
  if (path === "/grupos") return "groups";
  if (path.startsWith("/grupos/")) return "groupDetail";
  if (path === "/perfil/configuracoes") return "settings";
  return "login";
}

export function getCurrentId() {
  return window.location.pathname.replace(/\/+$/, "").split("/").at(-1);
}
