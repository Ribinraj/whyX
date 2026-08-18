import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(__dirname, ".") }
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./test/setup.ts"],
    css: true,
    // The root release gate already runs workspaces serially; bounding the
    // per-app pool prevents false five-second UI timeouts on loaded hosts.
    minWorkers: 1,
    maxWorkers: 2,
  },
});
