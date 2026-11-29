import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base:
    process.env.VITE_BASE_PATH ??
    (process.env.GITHUB_ACTIONS
      ? `/${process.env.GITHUB_REPOSITORY?.split("/").at(-1) ?? "dizisso"}/`
      : "./"),
  build: { target: "es2022", sourcemap: false, chunkSizeWarningLimit: 650 },
  server: { host: "127.0.0.1", port: 4190, strictPort: true },
  test: { include: ["tests/unit/**/*.test.ts"], environment: "node" },
});
