import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  root: "src",
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
  },
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    rolldownOptions: {
      input: {
        popup: fileURLToPath(new URL("src/index.html", import.meta.url)),
        settings: fileURLToPath(new URL("src/settings.html", import.meta.url)),
      },
    },
  },
});
