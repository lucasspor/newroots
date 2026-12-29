import { execFileSync } from "node:child_process";
import { writeFileSync, renameSync } from "node:fs";
import { join } from "node:path";

import {
  setup,
  readConfig,
  missing,
  checkStorage,
  apiSettings,
  configDir,
} from "./production-config.js";
import { prepareRole, auditRole } from "./production-db.js";
import { checkHealth } from "./operations.js";
import { mailConfig } from "../apps/api/src/authConfig.js";
import nodemailer from "nodemailer";

import { installTimers } from "./timers.js";
const cmd = process.argv[2];
let stage = "carregar configuração privada";
async function main() {
  if (cmd === "setup") {
    setup();
    console.log(
      "Configuração criada em " +
        configDir +
        "/production.env. Guarde as chaves em cofre separado.",
    );
    return;
  }
  const env = readConfig();
  if (cmd === "mail") {
    Object.assign(process.env, env);
    await import("../apps/api/src/testMail.js");
    return;
  }
  if (cmd === "rotate") {
    Object.assign(process.env, env);
    process.argv.splice(2, 1);
    await import("../apps/api/src/rotateTotp.js");
    return;
  }
  if (cmd === "health" || cmd === "backup" || cmd === "drill") {
    Object.assign(process.env, env);
    process.argv[2] = cmd;
    await import("./ops.js");
    return;
  }
  const issues = missing(env);
  if (issues.length) {
    console.error("Confira em production.env — " + issues.join(", "));
    process.exitCode = 1;
    return;
  }
  const compose = (...args) =>
    execFileSync(
      "docker",
      [
        "compose",
        "--env-file",
        "/dev/null",
        "-f",
        "compose.production.yaml",
        ...args,
      ],
      { env: { ...process.env, ...env }, stdio: "inherit" },
    );
  stage = "validar armazenamento criptografado e montagem externa";
  checkStorage(env);
  stage = "confirmar suporte aos agendamentos do usuário";
  execFileSync("systemctl", ["--user", "show-environment"], {
    stdio: "ignore",
  });
  if (
    execFileSync(
      "loginctl",
      ["show-user", env.RUN_UID, "-p", "Linger", "--value"],
      { encoding: "utf8" },
    ).trim() !== "yes"
  )
    throw Error("Linger");
  stage = "validar o Compose";
  compose("config", "--quiet");
  stage = "autenticar no SMTP";
  await nodemailer.createTransport(mailConfig(env).transport).verify();
  if (cmd === "check") {
    console.log("Configuração, volumes e conexão SMTP verificados.");
    return;
  }
  if (cmd !== "start") throw Error("Comando inválido");
  stage = "preparar o frontend";
  execFileSync("npm", ["run", "build"], { stdio: "inherit" });
  stage = "preparar banco e permissões";
  compose("up", "-d", "--wait", "db");
  execFileSync(process.execPath, ["apps/api/src/db/migrate.js"], {
    env: { ...process.env, ...env },
    stdio: "pipe",
  });
  await prepareRole(env);
  const temp = join(configDir, "api-" + crypto.randomUUID());
  writeFileSync(temp, JSON.stringify(apiSettings(env)), {
    mode: 0o600,
    flag: "wx",
  });
  renameSync(temp, join(configDir, "api"));
  stage = "agendar as verificações no systemd do usuário";
  installTimers(configDir);
  stage = "iniciar API e proxy";
  compose("up", "-d", "--wait", "--force-recreate", "--no-deps", "api");
  compose("up", "-d", "--wait", "--no-deps", "proxy");
  stage = "confirmar o HTTPS público e o acesso da API";
  await auditRole(env);
  for (let i = 0; i < 12; i++) {
    try {
      await checkHealth(env);
      console.log("Newroots disponível em " + env.APP_URL);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  }
  throw Error("HTTPS");
}
main().catch((e) => {
  console.error("Falha ao " + stage + ".");
  if (
    [
      "Volume PostgreSQL criptografado não confirmado.",
      "Separe volume, cofre, código e cópias.",
      "Cópia externa indisponível.",
      "Permissões do cofre inválidas",
    ].includes(e.message)
  )
    console.error(e.message);
  if (e.message === "Linger")
    console.error(
      "Ative o linger do usuário de serviço para manter os agendamentos após logout.",
    );
  if (e.code === "EEXIST") console.error("Arquivo já existente preservado.");
  if (e.code === "ENOENT")
    console.error("Confira os arquivos do cofre e os programas instalados.");
  process.exitCode = 1;
});
