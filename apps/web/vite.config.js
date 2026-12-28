import { defineConfig } from "vite";

const previewHost = process.env.CODEX_PREVIEW_HOST;

export default defineConfig({
  appType: "spa",
  server: {
    allowedHosts: previewHost ? [previewHost] : [],
    proxy: { "/api": "http://127.0.0.1:3001" },
  },
});
