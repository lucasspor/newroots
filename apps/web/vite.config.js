import { defineConfig, loadEnv } from "vite";
import { fileURLToPath } from "node:url";
import { localPorts } from "../../scripts/local-config.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const { web, api } = localPorts(
  loadEnv("development", root, ["PORT", "APP_URL"]),
);
const previewHost = process.env.CODEX_PREVIEW_HOST;
const server = {
  allowedHosts: previewHost ? [previewHost] : [],
  port: web,
  strictPort: true,
  proxy: { "/api": "http://127.0.0.1:" + api },
};
export default defineConfig({ appType: "spa", server, preview: server });
