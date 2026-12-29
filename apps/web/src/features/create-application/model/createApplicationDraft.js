export function createApplicationDraft(data) {
  const draft = Object.fromEntries(data);
  draft.groupId = draft.groupId || null;
  for (const key of ["latitude", "longitude"])
    draft[key] = draft[key] ? Number(draft[key]) : null;
  for (const field of ["shareAddress", "shareInterview", "shareNotes"])
    draft[field] = data.has(field);
  return draft;
}
