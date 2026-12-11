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

export interface StorageConfig {
  accessKeyId: string;
  endpoint: string;
  region: string;
  secretAccessKey: string;
}

let storageConfig: StorageConfig | undefined;

/**
 * Neon Object Storage credentials, read on first use rather than at import. Only file
 * uploads need them, so an environment without the `AWS_*` secrets still boots; the upload
 * routes fail with a 500 instead.
 *
 * These are exactly the values Neon generates for a storage credential. Bucket names are not
 * configuration: each `StorageService` subclass names its own (`server/shared/storage.ts`).
 */
export function getStorageConfig(): StorageConfig {
  storageConfig ??= {
    accessKeyId: requireEnv("AWS_ACCESS_KEY_ID"),
    endpoint: requireEnv("AWS_ENDPOINT_URL_S3"),
    region: requireEnv("AWS_REGION"),
    secretAccessKey: requireEnv("AWS_SECRET_ACCESS_KEY"),
  };
  return storageConfig;
}
