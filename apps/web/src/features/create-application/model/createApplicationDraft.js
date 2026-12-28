export function createApplicationDraft(data) {
  const draft = Object.fromEntries(data);
  draft.groupId = draft.groupId || null;
  for (const key of ["latitude", "longitude"])
    draft[key] = draft[key] ? Number(draft[key]) : null;
  return draft;
}
