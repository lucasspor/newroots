import { execFileSync } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
export function writeTimers(dir, configDir) {
  mkdirSync(dir, { recursive: true });
  const escape = (s) => JSON.stringify(s.replaceAll("%", "%%"));
  for (const [job, when] of [
    ["health", "*:0/10"],
    ["backup", "*-*-* 03:15:00"],
  ]) {
    const name = "newroots-" + job;
    writeFileSync(
      join(dir, name + ".service"),
      `[Unit]
Description=Newroots ${job}
[Service]
Type=oneshot
WorkingDirectory=${process.cwd().replaceAll("%", "%%")}
Environment=${escape("NEWROOTS_CONFIG=" + configDir)}
ExecStart=${escape(process.execPath)} scripts/production.js ${job}
UMask=0077
`,
    );
    writeFileSync(
      join(dir, name + ".timer"),
      `[Unit]
Description=Newroots ${job}
[Timer]
OnCalendar=${when}
Persistent=true
[Install]
WantedBy=timers.target
`,
    );
  }
}
export function installTimers(configDir) {
  writeTimers(join(homedir(), ".config/systemd/user"), configDir);
  const ctl = (...args) =>
    execFileSync("systemctl", ["--user", ...args], { stdio: "inherit" });
  ctl("daemon-reload");
  ctl("enable", "--now", "newroots-health.timer", "newroots-backup.timer");
}
