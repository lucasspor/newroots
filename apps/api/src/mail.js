import { mailConfig } from "./authConfig.js";
import nodemailer from "nodemailer";
import { z } from "zod";

async function deliver(config, to, subject, text) {
  if (!config.transport) throw Error("SMTP indisponível");
  const recipient = z.email().parse(to);
  const result = await nodemailer.createTransport(config.transport).sendMail({
    from: config.from,
    to: recipient,
    subject,
    text,
  });
  if (result?.rejected?.length || result?.accepted?.length === 0)
    throw Error("Destinatário recusado");
}

export function recoveryMailer() {
  const config = mailConfig();
  if (!config.transport) return null;
  return (to, token) => {
    const url = new URL("/recuperar-senha", config.origin);
    url.hash = "token=" + token;
    return deliver(
      config,
      to,
      "Redefina sua senha do Newroots",
      "Use este link em até 30 minutos para definir uma nova senha:\n" +
        url.href +
        "\n\nSe não fez o pedido, ignore esta mensagem.",
    );
  };
}
export function sendVerification(to, code) {
  return deliver(
    mailConfig(),
    to,
    "Confirme seu e-mail no Newroots",
    "Seu código de confirmação é " +
      code +
      ". Ele expira em 10 minutos. Se não solicitou, ignore esta mensagem.",
  );
}
export function sendTestMail(to) {
  const config = mailConfig();
  return deliver(
    config,
    to,
    "Newroots · Teste de entrega",
    "Este é um teste do serviço de e-mail do Newroots. Nenhuma senha foi alterada.\n\nAbrir o aplicativo\n" +
      config.origin,
  );
}
export function sendOpsAlert(to, summary) {
  return deliver(mailConfig(), to, "Newroots · Alerta operacional", summary);
}
