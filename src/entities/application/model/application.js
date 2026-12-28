export const statusOptions = [
  "Candidatura enviada",
  "Em análise",
  "Entrevista marcada",
  "Aprovado",
  "Reprovado",
  "Desisti",
];

export function statusTone(status) {
  if (status === "Entrevista marcada" || status === "Aprovado")
    return "interview";
  if (status === "Em análise") return "review";
  return "sent";
}
