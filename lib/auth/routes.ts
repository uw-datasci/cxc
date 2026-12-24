/**
 * Paths of the auth pages (the `(auth)` route group). Client-safe, so the proxy, server
 * guards, and client forms all link through the same constants.
 */
export const AUTH_ROUTES = {
  signIn: "/sign-in",
  signUp: "/sign-up",
  verifyEmail: "/verify-email",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
} as const;

/** Query param on `/sign-in` naming where to land afterwards; see {@link signInHref}. */
export const NEXT_PARAM = "next";

/**
 * Link to sign-in that returns to `next` afterwards (e.g. the page the profile menu was
 * opened on). Sign-in links without it land in the application portal.
 */
export function signInHref(next: string): string {
  return `${AUTH_ROUTES.signIn}?${new URLSearchParams({ [NEXT_PARAM]: next })}`;
}

/**
 * `next` if it is safe to redirect to, otherwise `fallback`. Only same-site paths pass
 * ("/..." but not "//host" or "/\\host", which browsers treat as another origin), and
 * auth pages are refused so a sign-in can't loop back into the auth flow.
 */
export function safeNextPath(next: string | null | undefined, fallback: string): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return fallback;
  }
  const pathname = next.split(/[?#]/, 1)[0];
  const isAuthPage = Object.values(AUTH_ROUTES).some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
  return isAuthPage ? fallback : next;
}
