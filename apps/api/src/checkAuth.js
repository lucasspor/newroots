import { googleClientId, mailConfig } from "./authConfig.js";
import nodemailer from "nodemailer";

const mail = mailConfig();
if (googleClientId())
  console.log(
    "Google — formato do ID válido. Confirme a origem no Google Cloud e teste o login.",
  );
else {
  console.error("Google — confira GOOGLE_CLIENT_ID no .env.");
  process.exitCode = 1;
}
if (mail.issues.length) {
  console.error(
    "Recuperação — confira no .env os campos " + mail.issues.join(", ") + ".",
  );
  process.exitCode = 1;
} else if (process.argv.includes("--smtp")) {
  try {
    await nodemailer.createTransport(mail.transport).verify();
    console.log("SMTP — conexão validada sem enviar mensagem.");
  } catch {
    console.error(
      "SMTP — falha de conexão ou autenticação. Confira servidor, porta e credenciais.",
    );
    process.exitCode = 1;
  }
} else
  console.log(
    "Recuperação — configuração preenchida. Use --smtp para testar a conexão.",
  );
