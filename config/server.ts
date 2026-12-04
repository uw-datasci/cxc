import "server-only";

/**
 * Server-only environment variables.
 *
 * Usage:
 * 1. Add the variable to `.env` / your secrets manager (e.g. Infisical).
 * 2. Add a typed field below using `requireEnv`.
 * 3. Import `serverConfig` in Server Components, Route Handlers, Server Actions,
 *    and `server/` domain code. Do not import this file from client components.
 */

function requireEnv(name: string): string {
  const raw = process.env[name]?.trim();
  if (!raw) throw new Error(`Missing required environment variable: ${name}`);

  return raw;
}

export const serverConfig = {
  adminDatabaseUrl: requireEnv("ADMIN_DATABASE_URL"),
  databaseUrl: requireEnv("DATABASE_URL"),
  neonAuthBaseUrl: requireEnv("NEON_AUTH_BASE_URL"),
  neonAuthCookieSecret: requireEnv("NEON_AUTH_COOKIE_SECRET"),
  resendApiKey: requireEnv("RESEND_API_KEY"),
  resendFromEmail: requireEnv("RESEND_FROM_EMAIL"),
} as const;

export interface R2Config {
  accessKeyId: string;
  accountId: string;
  bucketName: string;
  secretAccessKey: string;
}

let r2Config: R2Config | undefined;

/**
 * Cloudflare R2 credentials, read on first use rather than at import. Only resume uploads
 * need them, so an environment without the `R2_*` secrets still boots; the upload route
 * fails with a 500 instead.
 */
export function getR2Config(): R2Config {
  r2Config ??= {
    accessKeyId: requireEnv("R2_ACCESS_KEY_ID"),
    accountId: requireEnv("R2_ACCOUNT_ID"),
    bucketName: requireEnv("R2_BUCKET_NAME"),
    secretAccessKey: requireEnv("R2_SECRET_ACCESS_KEY"),
  };
  return r2Config;
}
