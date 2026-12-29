import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/**
 * - `server-only` is swapped for an empty file: its real entry throws outside a Server Component.
 * - `env` is made up, so config/server.ts loads and no test can reach a real service.
 * - Raft is inlined because it imports "next/server" in a way plain Node can't resolve.
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": local("."),
      "server-only": local("node_modules/server-only/empty.js"),
    },
  },
  test: {
    include: ["**/*.test.ts"],
    exclude: ["node_modules/**", ".next/**"],
    server: { deps: { inline: ["@uw-datasci/raft"] } },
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
