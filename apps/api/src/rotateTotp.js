import { db, transaction } from "./db/db.js";
import { rotateTotp } from "./security.js";
try {
  const args = process.argv.slice(2);
  const apply = args.length === 1 && args[0] === "--apply";
  if (args.length && !apply) throw Error("Argumentos");
  const count = await transaction((client) =>
    rotateTotp(client, process.env.TOTP_NEXT_KEY, apply),
  );
  console.log(
    count +
      " contas com segundo fator. " +
      (apply
        ? "Rotação concluída. Configure TOTP_KEY com a nova chave e limpe TOTP_NEXT_KEY antes de iniciar o serviço."
        : "Simulação concluída sem alterar o banco."),
  );
} catch {
  console.error(
    "Rotação cancelada. Verifique o banco, TOTP_KEY e uma TOTP_NEXT_KEY distinta com 64 dígitos hexadecimais.",
  );
  process.exitCode = 1;
} finally {
  await db.end();
}
