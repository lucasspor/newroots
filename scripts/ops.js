import { backup, checkHealth } from "./operations.js";
const job = process.argv[2];
if (!["backup", "health", "drill"].includes(job))
  throw Error("Operação inválida.");
const label =
  job === "backup" ? "Backup, cópia e restauração" : "Saúde da API e do banco";
try {
  if (job === "drill") {
    console.error(
      "SIMULAÇÃO de incidente do Newroots. Confira o registro no journal. Nenhum incidente foi detectado.",
    );
  } else {
    if (process.env.COMPOSE_FILE === "compose.production.yaml") {
      if (job === "backup") {
        const { checkStorage } = await import("./production-config.js");
        checkStorage(process.env);
      } else {
        const { auditRole } = await import("./production-db.js");
        await auditRole(process.env);
      }
    }
    await (job === "backup" ? backup : checkHealth)(process.env);
    console.log(label + " — verificação concluída.");
  }
} catch (error) {
  process.exitCode = 1;
  const message =
    label +
    " — falha em " +
    new Date().toISOString() +
    ". Confira a infraestrutura e a configuração do Newroots.";
  console.error(message);
  if (
    [
      "Caminhos",
      "Separação",
      "Chave",
      "Retenção",
      "Destino",
      "Cópia",
      "APP_URL",
    ].includes(error.message)
  )
    console.error(error.message);
}
