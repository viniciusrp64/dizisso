import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { contentSecurityPolicy } from "./config/security.ts";

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    {
      name: "dizisso-content-policy",
      apply: "build",
      transformIndexHtml: {
        order: "post",
        handler: () => [
          {
            tag: "meta",
            attrs: {
              "http-equiv": "Content-Security-Policy",
              content: contentSecurityPolicy(
                loadEnv(mode, process.cwd(), "VITE_").VITE_RELAY_URLS,
              ),
            },
            injectTo: "head-prepend",
          },
        ],
      },
    },
  ],
  base:
    process.env.VITE_BASE_PATH ??
    (process.env.GITHUB_ACTIONS
      ? `/${process.env.GITHUB_REPOSITORY?.split("/").at(-1) ?? "dizisso"}/`
      : "./"),
  build: { target: "es2022", sourcemap: false, chunkSizeWarningLimit: 650 },
  server: { host: "127.0.0.1", port: 4190, strictPort: true },
  test: { include: ["tests/unit/**/*.test.ts"], environment: "node" },
}));
