import { statusTone } from "../../../entities/application/index.js";

function readFormValue(formData, key) {
  return String(formData.get(key) || "").trim();
}

export function createApplicationDraft(formData, owner) {
  const role = readFormValue(formData, "role");
  const company = readFormValue(formData, "company");
  if (!role || !company) return null;

  const status = "Candidatura enviada";
  return {
    id: `vaga-${Date.now()}`,
    role,
    company,
    city: readFormValue(formData, "city"),
    neighborhood: readFormValue(formData, "neighborhood"),
    ownerName: owner.name,
    ownerInitials: owner.initials,
    url: readFormValue(formData, "url"),
    notes: readFormValue(formData, "notes"),
    responseState: "nao",
    responseNote: "",
    interviewDate: readFormValue(formData, "interviewDate"),
    status,
    tone: statusTone(status),
    initials: company.slice(0, 1).toUpperCase(),
    date: "Agora",
  };
}
