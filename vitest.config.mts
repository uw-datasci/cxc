import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": local("."),
      // Next swaps this out itself; its real entry throws outside a Server Component.
      "server-only": local("node_modules/server-only/empty.js"),
    },
  },
  test: {
    include: ["**/*.test.ts"],
    exclude: ["node_modules/**", ".next/**"],
    // It imports "next/server" without an extension, which plain Node can't resolve.
    server: { deps: { inline: ["@uw-datasci/raft"] } },
    // Made up, so config/server.ts loads and no test can reach a real service.
    env: {
      ADMIN_DATABASE_URL: "postgres://test:test@db.invalid/test",
      DATABASE_URL: "postgres://test:test@db.invalid/test",
      NEON_AUTH_BASE_URL: "https://auth.invalid",
      NEON_AUTH_COOKIE_SECRET: "test-cookie-secret-that-is-long-enough",
      RESEND_API_KEY: "test",
      RESEND_FROM_EMAIL: "test@example.com",
    },
  },
});
