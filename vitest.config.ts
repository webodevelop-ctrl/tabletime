import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    // Component tests opt in to a DOM with: // @vitest-environment jsdom
    environment: "node",
    include: ["{app,components,lib,scripts}/**/*.test.{ts,tsx}"],
  },
});
