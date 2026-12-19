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
