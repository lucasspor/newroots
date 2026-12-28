export function createApplicationDraft(data) {
  const draft = Object.fromEntries(data);
  draft.groupId = draft.groupId || null;
  return draft;
}
