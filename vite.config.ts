import { defineConfig } from "vitest/config";

// Deployed as the GitHub user site (RajH995.github.io), so assets live at the domain root.
export default defineConfig({
  base: "/",
  build: { target: "es2022", assetsInlineLimit: 0 },
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});
