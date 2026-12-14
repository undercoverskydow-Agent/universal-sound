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
        const manifest = readFileSync(resolve(process.cwd(), "manifest.json"), "utf8");
        this.emitFile({
          type: "asset",
          fileName: "manifest.json",
          source: manifest,
        });
      },
    },
  ],
  build: {
    outDir: "dist",
    rollupOptions: {
      input: {
        popup: "index.html",
      },
    },
  },
});
