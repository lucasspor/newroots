import { keyReady } from "./security.js";
import { appOrigin } from "./authConfig.js";
const missing = [];
if (!appOrigin()) missing.push("APP_URL");
if (!keyReady()) missing.push("TOTP_KEY");
if (!process.env.DATABASE_URL) missing.push("DATABASE_URL");
if (missing.length) {
  console.error("Confira " + missing.join(", "));
  process.exitCode = 1;
} else
  console.log(
    "Configuração de acesso local válida. Nenhum provedor externo necessário.",
  );
