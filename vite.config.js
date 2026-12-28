import { defineConfig } from "vite";

const previewHost = process.env.CODEX_PREVIEW_HOST;

export default defineConfig({
  appType: "spa",
  server: previewHost ? { allowedHosts: [previewHost] } : {},
});
