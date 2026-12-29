import { readFileSync } from "node:fs";
Object.assign(
  process.env,
  JSON.parse(readFileSync("/run/secrets/api", "utf8")),
);
await import("./index.js");
