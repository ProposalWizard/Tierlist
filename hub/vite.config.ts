import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/** Local runs get made-up secrets and their own saved data, so several people can work side by side. */
const dev = process.env.HUB_DEV_PORT ? { port: Number(process.env.HUB_DEV_PORT), data: process.env.HUB_DEV_DATA ?? "main", pretend: process.env.HUB_PRETEND } : null;
export default defineConfig({
  publicDir: "web/public",
  build: { outDir: "dist", target: "es2022", sourcemap: false, assetsInlineLimit: 2048, chunkSizeWarningLimit: 900 },
  server: { host: "127.0.0.1", port: dev?.port ?? 5181, strictPort: true, watch: { ignored: ["**/.dev/**", "**/docs/**", "**/tests/**", "**/.wrangler/**"] } },
  cacheDir: `node_modules/.vite-${dev?.data ?? "main"}`,
  plugins: [react(), cloudflare({
    persistState: dev ? { path: `.dev/${dev.data}` } : true, inspectorPort: false,
    config: dev ? (c) => { c.vars = { ...c.vars, SITE: `http://127.0.0.1:${dev.port}`, HUB_SECRET: "local-development-secret-not-used-anywhere-real", HUB_SETUP_KEY: "local-development-setup-key-0000", ...(dev.pretend ? { PRETEND: dev.pretend } : {}) }; } : undefined,
  })],
});
