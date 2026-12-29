import { z } from "zod";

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
