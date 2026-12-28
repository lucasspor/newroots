export { statusOptions } from "@newroots/contracts";

export function statusTone(status) {
  if (status === "Entrevista marcada" || status === "Aprovado")
    return "interview";
  if (status === "Em análise") return "review";
  return "sent";
}
