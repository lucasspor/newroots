import { z } from "zod";

export function googleClientId(env = process.env) {
  const id = env.GOOGLE_CLIENT_ID?.trim();
  return id && /^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(id)
    ? id
    : null;
}

export function mailConfig(env = process.env) {
  const origin = URL.parse(env.APP_URL || "");
  const local = env.NODE_ENV !== "production";
  const loopback = (host) =>
    local && ["localhost", "127.0.0.1", "[::1]"].includes(host);
  const host = env.SMTP_HOST?.trim();
  const port = Number(env.SMTP_PORT || 587);
  const user = env.SMTP_USER?.trim();
  const pass = env.SMTP_PASS;
  const from = env.MAIL_FROM?.trim();
  const issues = [];
  if (
    !origin ||
    origin.username ||
    origin.password ||
    origin.search ||
    origin.hash ||
    origin.pathname !== "/" ||
    !(
      origin.protocol === "https:" ||
      (origin.protocol === "http:" && loopback(origin.hostname))
    )
  )
    issues.push("APP_URL");
  if (!host || /[\s/@]/.test(host)) issues.push("SMTP_HOST");
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    issues.push("SMTP_PORT");
  if (!loopback(host) || user || pass) {
    if (!user) issues.push("SMTP_USER");
    if (!pass) issues.push("SMTP_PASS");
  }
  if (!z.email().safeParse(from).success) issues.push("MAIL_FROM");
  if (issues.length) return { issues };
  return {
    issues,
    origin: origin.origin,
    from,
    transport: {
      host,
      port,
      secure: port === 465,
      requireTLS: !loopback(host),
      auth: user ? { user, pass } : undefined,
      connectionTimeout: 10000,
      socketTimeout: 15000,
    },
  };
}
