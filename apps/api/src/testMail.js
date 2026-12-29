import { sendTestMail } from "./mail.js";
import { mailConfig } from "./authConfig.js";
import { z } from "zod";

const { issues } = mailConfig();
if (!z.email().safeParse(process.env.SMTP_TEST_TO?.trim()).success)
  issues.push("SMTP_TEST_TO");
if (issues.length) {
  console.error("Confira os campos de configuração " + issues.join(", ") + ".");
  process.exitCode = 1;
} else {
  try {
    await sendTestMail(process.env.SMTP_TEST_TO.trim());
    console.log(
      "O servidor SMTP aceitou a mensagem. Confira a caixa de entrada e o spam do destinatário de teste.",
    );
  } catch {
    console.error(
      "O envio falhou. Verifique a conexão, as credenciais SMTP e a autorização do remetente.",
    );
    process.exitCode = 1;
  }
}
