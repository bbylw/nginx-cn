import { copyFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [
    react(),
    {
      // GitHub Pages 没有 SPA 回退规则，直接访问 /docs/overview 之类深链接会 404。
      // 复制一份 index.html 作为 404 页，交给前端路由接管。
      name: "spa-fallback-404",
      apply: "build",
      closeBundle() {
        copyFileSync("dist/index.html", "dist/404.html");
      },
    },
  ],
  server: {
    port: 5173,
    host: true,
  },
  preview: {
    port: 4173,
  },
  build: {
    outDir: "dist",
  },
});
