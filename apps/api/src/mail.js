import { mailConfig } from "./authConfig.js";
import nodemailer from "nodemailer";

export function recoveryMailer() {
  const { transport, from, origin } = mailConfig();
  if (!transport) return null;
  return async (to, token) => {
    const transporter = nodemailer.createTransport(transport);
    const url = new URL("/recuperar-senha", origin);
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
