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

// The application dates are plain constants, kept here rather than in `clientConfig` so a later
// deadline never reaches the browser before it is announced.
export const serverConfig = {
  applicationsDueAt: "2027-01-08T23:59:59-05:00",
  applicationsExtendedTo: "2027-01-10T23:59:59-05:00",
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
 * Neon Object Storage credentials, read on first use so the app boots without them.
 * Buckets are named in code by each `StorageService` subclass.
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
