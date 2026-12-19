import { RaftResponse } from "@uw-datasci/raft";
import { NextResponse, type NextRequest } from "next/server";
import { COMING_SOON_PATH, siteConfig } from "@/config/site";
import { AUTH_ROUTES } from "@/lib/auth/routes";
import { auth } from "@/lib/auth/server";

const requireSession = auth.middleware({ loginUrl: AUTH_ROUTES.signIn });
const PRELAUNCH_API_PATHS = new Set(["/api/waitlist"]);

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (siteConfig.comingSoon && pathname !== COMING_SOON_PATH) {
    if (pathname === "/api" || pathname.startsWith("/api/")) {
      if (!PRELAUNCH_API_PATHS.has(pathname)) return RaftResponse.notFound();
      return NextResponse.next();
    }

    return NextResponse.redirect(new URL(COMING_SOON_PATH, request.url));
  }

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
