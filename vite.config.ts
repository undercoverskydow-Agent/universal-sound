import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "emit-chrome-extension-manifest",
      apply: "build",
      generateBundle() {
        const manifest = JSON.parse(
          readFileSync(resolve(process.cwd(), "manifest.json"), "utf8"),
        );
        manifest.action.default_popup = "index.html";
        manifest.background.service_worker = "background.js";
        this.emitFile({
          type: "asset",
          fileName: "manifest.json",
          source: `${JSON.stringify(manifest, null, 2)}\n`,
        });
      },
    },
  ],
  base: "./",
  build: {
    outDir: "dist",
    rollupOptions: {
      input: {
        popup: "index.html",
      },
    },
  },
});
