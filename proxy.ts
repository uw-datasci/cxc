import { RaftResponse } from "@uw-datasci/raft";
import { NextResponse, type NextRequest } from "next/server";
import { COMING_SOON_PATH, siteConfig } from "@/config/site";
import { AUTH_ROUTES } from "@/lib/auth/routes";
import { auth } from "@/lib/auth/server";

const requireSession = auth.middleware({ loginUrl: AUTH_ROUTES.signIn });
const PRELAUNCH_API_PATHS = new Set(["/api/waitlist"]);

/**
 * Query param Neon Auth appends to `callbackURL` when returning from Google / GitHub. Only
 * its middleware swaps it for the session cookie (it redirects to the same URL without the
 * param, with `Set-Cookie`); without that, the page renders signed out and `requireUser()`
 * bounces to sign-in. The SDK does not export the name, so it is mirrored here.
 */
const OAUTH_SESSION_VERIFIER_PARAM = "neon_auth_session_verifier";

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (siteConfig.comingSoon && pathname !== COMING_SOON_PATH) {
    if (pathname === "/api" || pathname.startsWith("/api/")) {
      if (!PRELAUNCH_API_PATHS.has(pathname)) return RaftResponse.notFound();
      return NextResponse.next();
    }

    return NextResponse.redirect(new URL(COMING_SOON_PATH, request.url));
  }

  if (request.nextUrl.searchParams.has(OAUTH_SESSION_VERIFIER_PARAM))
    return requireSession(request);

  if (pathname === "/admin" || pathname.startsWith("/admin/")) return requireSession(request);

  return NextResponse.next();
}

export const config = {
  // Every route except Next internals, the app/ favicon and icon, and static files from
  // public/ (/home/* landing-page assets, /team/* photos, /sponsors/* logos). Don't exclude
  // by file extension: a dynamic route such as /api/auth/[...path] would then be reachable
  // as /api/auth/anything.json.
  matcher: ["/((?!_next/|__nextjs|favicon\\.ico$|icon\\.png$|home/|team/|sponsors/).*)"],
};
