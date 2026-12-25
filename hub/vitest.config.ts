import { defineConfig } from "vitest/config";
export default defineConfig({ test: { include: ["tests/**/*.test.ts", "worker/**/*.test.ts"], environment: "node", pool: "threads", testTimeout: 20_000 } });
