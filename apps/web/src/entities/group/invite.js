export function invitation(value) {
  const match = value.match(/^#convite=([0-9a-f-]{36})$/i);
  return match?.[1] || "";
}
export function inviteUrl(code) {
  return location.origin + "/grupos#convite=" + code;
}
export function parseInvite(value) {
  const raw = value.trim();
  if (raw.startsWith(location.origin + "/grupos#"))
    return invitation(new URL(raw).hash);
  return raw;
}
