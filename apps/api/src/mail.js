import nodemailer from "nodemailer";

export function recoveryMailer() {
  const {
    SMTP_HOST: host,
    SMTP_USER: user,
    SMTP_PASS: pass,
    MAIL_FROM: from,
    APP_URL: origin,
  } = process.env;
  const port = Number(process.env.SMTP_PORT || 587);
  const local =
    ["localhost", "127.0.0.1"].includes(host) &&
    process.env.NODE_ENV !== "production";
  if (!host || !from || !origin || (!local && (!user || !pass))) return null;
  const base = new URL(origin);
  if (
    base.protocol !== "https:" &&
    !(
      process.env.NODE_ENV !== "production" &&
      ["localhost", "127.0.0.1"].includes(base.hostname)
    )
  )
    return null;
  return async (to, token) => {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: !local,
      auth: user ? { user, pass } : undefined,
      connectionTimeout: 10000,
      socketTimeout: 15000,
    });
    const url = new URL("/recuperar-senha", base);
    url.hash = "token=" + token;
    await transporter.sendMail({
      from,
      to,
      subject: "Redefina sua senha do Newroots",
      text:
        "Use este link em até 30 minutos para definir uma nova senha:\n" +
        url.href +
        "\n\nSe não fez o pedido, ignore esta mensagem.",
    });
  };
}
