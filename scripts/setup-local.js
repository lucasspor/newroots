import { initLocal } from "./local-config.js";
console.log(
  initLocal(".env") ? "Arquivo local criado." : "Arquivo existente preservado.",
);
