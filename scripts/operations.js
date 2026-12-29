import { requireComposeDb } from "./local-config.js";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { constants, createReadStream } from "node:fs";
import {
  copyFile,
  mkdir,
  readdir,
  realpath,
  stat,
  unlink,
} from "node:fs/promises";
import { isAbsolute, join, sep } from "node:path";
import { appOrigin } from "../apps/api/src/authConfig.js";

export async function checkHealth(env) {
  const origin = appOrigin(env);
  if (!origin) throw Error("APP_URL");
  const response = await fetch(origin + "/api/health", {
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok || (await response.json()).status !== "ok")
    throw Error("API");
}

async function checksum(file) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest("hex");
}
export async function prune(dir, days, now = Date.now()) {
  if (!days) return;
  const cutoff = now - days * 86400000;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const match =
      /^nr-(\d{13})-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.gpg$/.exec(
        entry.name,
      );
    if (!entry.isFile() || !match || Number(match[1]) >= cutoff) continue;
    const path = join(dir, entry.name);
    if ((await stat(path)).mtimeMs < cutoff) await unlink(path);
  }
}
export async function backup(env) {
  const days = env.BACKUP_RETENTION_DAYS
    ? Number(env.BACKUP_RETENTION_DAYS)
    : null;
  if (days !== null && (!Number.isSafeInteger(days) || days < 1))
    throw Error("Retenção");
  const paths = [env.BACKUP_DIR, env.BACKUP_COPY_DIR, env.BACKUP_KEY_FILE];
  if (!paths.every((p) => p && isAbsolute(p))) throw Error("Caminhos");
  const [local, remote, key] = await Promise.all(paths.map((p) => realpath(p)));
  const repo = await realpath(".");
  const within = (parent, path) =>
    path === parent || path.startsWith(parent + sep);
  if (
    [local, remote, key].some((p) => p === sep || within(repo, p)) ||
    [local, remote].some((p) => within(p, key) || within(p, repo)) ||
    within(local, remote) ||
    within(remote, local)
  )
    throw Error("Separação");
  requireComposeDb(env);
  const info = await stat(key);
  if (!info.isFile() || info.mode & 0o077 || info.size < 32)
    throw Error("Chave");
  const dirs = [local, remote].map((d) => join(d, "newroots-verified"));
  for (const dir of dirs) {
    await mkdir(dir, { recursive: true, mode: 0o700 });
    if ((await realpath(dir)) !== dir) throw Error("Destino");
  }
  const name = "nr-" + Date.now() + "-" + randomUUID() + ".gpg";
  const [source, copy] = dirs.map((d) => join(d, name));
  const run = (script, file) =>
    execFileSync("bash", ["scripts/" + script, file], { env, stdio: "pipe" });
  run("backup.sh", source);
  await copyFile(source, copy, constants.COPYFILE_EXCL);
  if ((await checksum(source)) !== (await checksum(copy))) throw Error("Cópia");
  run("check-restore.sh", copy);
  for (const dir of dirs) await prune(dir, days);
}
