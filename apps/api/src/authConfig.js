import { z } from "zod";

export function googleClientId(env = process.env) {
  const id = env.GOOGLE_CLIENT_ID?.trim();
  return id && /^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(id)
    ? id
    : null;
}

export function appOrigin(env = process.env) {
  const origin = URL.parse(env.APP_URL || "");
  const local = env.NODE_ENV !== "production";
  const loopback = (host) =>
    local && ["localhost", "127.0.0.1", "[::1]"].includes(host);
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
    return null;
  return origin.origin;
}

export function mailConfig(env = process.env) {
  const origin = appOrigin(env);
  const loopback = (host) =>
    env.NODE_ENV !== "production" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(host);
  const brevo =
    !!env.BREVO_SMTP_KEY || (env.NODE_ENV === "production" && !env.SMTP_HOST);
  const host = brevo ? "smtp-relay.brevo.com" : env.SMTP_HOST?.trim();
  const port = brevo ? 587 : Number(env.SMTP_PORT || 587);
  const user = env.SMTP_USER?.trim();
  const pass = brevo ? env.BREVO_SMTP_KEY?.trim() : env.SMTP_PASS;
  const from = env.MAIL_FROM?.trim();
  const issues = [];
  if (!origin) issues.push("APP_URL");
  if (!host || /[\s/@]/.test(host)) issues.push("SMTP_HOST");
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    issues.push("SMTP_PORT");
  if (!loopback(host) || user || pass) {
    if (!user) issues.push("SMTP_USER");
    if (!pass) issues.push(brevo ? "BREVO_SMTP_KEY" : "SMTP_PASS");
  }
  if (
    !z.email().safeParse(from).success ||
    (brevo && /@example\.(org|com|net)$/i.test(from))
  )
    issues.push("MAIL_FROM");
  if (issues.length) return { issues };
  return {
    issues,
    origin,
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

export function publicContact(env = process.env) {
  const controller = env.DATA_CONTROLLER?.trim();
  const email = env.PRIVACY_EMAIL?.trim();
  if (
    !controller ||
    controller.length > 150 ||
    !z.email().safeParse(email).success
  )
    return {};
  return { controller, email };
}

export function legalInfo(env = process.env) {
  const date = env.LEGAL_REVIEW_DATE;
  const bases = env.LEGAL_BASES?.trim();
  const transfers = env.INTERNATIONAL_TRANSFERS?.trim();
  const days = Number(env.BACKUP_RETENTION_DAYS);
  if (
    env.NODE_ENV !== "production" ||
    !publicContact(env).controller ||
    !z.iso.date().safeParse(date).success ||
    date > new Date().toISOString().slice(0, 10) ||
    !bases ||
    !transfers ||
    !Number.isSafeInteger(days) ||
    days < 1
  )
    return null;
  return { date, bases, transfers, days };
}
