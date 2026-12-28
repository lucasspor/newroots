export function createGroupDraft(name, city) {
  const normalizedName = name.trim();
  if (!normalizedName) return null;

  return {
    id: `grupo-${Date.now()}`,
    name: normalizedName,
    city: city.trim() || "Cidade a definir",
    members: 1,
    updates: 0,
    people: [
      { name: "Marina Costa", initials: "M", applications: 0, tone: "g-a" },
    ],
  };
}
