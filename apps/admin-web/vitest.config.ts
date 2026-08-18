import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": new URL("./", import.meta.url).pathname,
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
    // Keep component tests responsive on developer/CI hosts while Next and
    // Flutter build artefacts are being indexed in the same workspace.
    maxWorkers: 2,
  },
});
