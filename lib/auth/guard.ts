import "server-only";

import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { RaftResponse, withRaft } from "@uw-datasci/raft";

import { siteConfig } from "@/config/site";
import { UserService } from "@/server/users/users.service";
import type { AuthContext } from "@/types/auth";
import type { Role } from "./roles";
import { AUTH_ROUTES } from "./routes";
import { auth } from "./server";

/**
 * Resolves the current caller: identity from Neon Auth, role from `user_role`.
 *
 * Wrapped in React `cache()` so it runs at most once per request no matter how
 * many components or helpers ask for it. The session read is usually served
 * from the SDK's signed cookie cache, so the only real cost is one indexed
 * primary-key lookup against a database we are already querying.
 *
 * Returns `null` when there is no session — callers decide what that means.
 */
export const getAuthContext = cache(async (): Promise<AuthContext | null> => {
  await connection();

  const { data: session } = await auth.getSession();
  const user = session?.user;
  if (!user) return null;

  return {
    userId: user.id,
    email: user.email,
    name: user.name ?? null,
    emailVerified: Boolean(user.emailVerified),
    role: await new UserService(user.id).getRole(),
  };
});

/**
 * Requires an authenticated caller with a verified email address.
 *
 * For Server Components and Server Actions. Route handlers should use
 * {@link withAuth}, which returns a status code rather than a redirect.
 *
 * Verification is enforced here rather than at the auth server: Neon's
 * `requireEmailVerification` would block sign-in outright, which leaves a user
 * who never finished the flow with no session and therefore no way back to the
 * OTP screen. Letting the session exist but gating what it can reach keeps
 * `/verify-email` reachable, and keeps the rule in one greppable place.
 *
 * Pages that must stay reachable by an unverified caller — `/verify-email`
 * itself, above all — should call {@link getAuthContext} directly. Using
 * `requireUser()` there would redirect the user to the page they are already
 * on, in a loop.
 */
export async function requireUser(): Promise<AuthContext> {
  if (siteConfig.comingSoon) notFound();
  const ctx = await getAuthContext();
  if (!ctx) redirect(AUTH_ROUTES.signIn);
  if (!ctx.emailVerified) redirect(AUTH_ROUTES.verifyEmail);
  return ctx;
}

/**
 * For pages only a signed-out visitor needs (sign-in, sign-up, the portal welcome): sends
 * a signed-in caller on to `destination`, or to `/verify-email` if they have not verified
 * yet. Does nothing for a signed-out caller.
 */
export async function redirectIfSignedIn(destination: string): Promise<void> {
  const ctx = await getAuthContext();
  if (!ctx) return;
  redirect(ctx.emailVerified ? destination : AUTH_ROUTES.verifyEmail);
}

/**
 * Requires an authenticated caller holding one of `roles`.
 *
 * A caller with the wrong role gets a 404, not a 403: confirming that a page
 * exists but is off-limits leaks the shape of the organizer surface to anyone
 * probing for it.
 */
export async function requireRole(...roles: Role[]): Promise<AuthContext> {
  const ctx = await requireUser();
  if (!roles.includes(ctx.role)) notFound();
  return ctx;
}

/**
 * Route segment params, in the shape `withRaft` constrains its context to.
 *
 * Declare a route's params as a **type alias**, not an `interface` —
 * `type Params = { id: string }` picks up an implicit index signature and
 * satisfies this, whereas an equivalent `interface` does not and will not
 * compile.
 */
type RouteParams = Record<string, string | string[]>;

type RouteContext<TParams extends RouteParams = RouteParams> = {
  params: Promise<TParams>;
};

type RouteHandler<TParams extends RouteParams> = (
  request: Request,
  context: RouteContext<TParams>,
  auth: AuthContext
) => Response | Promise<Response>;

/**
 * Wraps a route handler so authorization — and error quarantine — are enforced
 * at the export site.
 *
 * Putting the check here rather than inside the handler body makes it visible
 * where the route is declared and greppable across the codebase — you can see
 * at a glance whether a route is guarded.
 *
 * The resolved {@link AuthContext} is passed as the third argument, so the
 * handler never needs to look the caller up again.
 *
 * An unverified caller gets a 403 — distinct from the 401 a signed-out caller
 * gets, so the client can tell "sign in" apart from "finish verifying" and
 * route to the right screen. Pass `allowUnverified` for the rare route that
 * must serve a half-onboarded user.
 *
 * @example
 * type Params = { id: string };
 * async function handler(_req: Request, { params }: RouteContext<Params>, auth: AuthContext) {
 *   return RaftResponse.ok(await findApplication(auth, (await params).id));
 * }
 * export const GET = withAuth(handler, { roles: ["organizer"] });
 */
export function withAuth<TParams extends RouteParams = Record<string, string>>(
  handler: RouteHandler<TParams>,
  options?: { roles?: readonly Role[]; allowUnverified?: boolean }
) {
  return withRaft<RouteContext<TParams>>(async (request, context) => {
    if (siteConfig.comingSoon) return RaftResponse.notFound();

    const ctx = await getAuthContext();

    if (!ctx) return RaftResponse.unauthorized();

    if (!ctx.emailVerified && !options?.allowUnverified) {
      return RaftResponse.forbidden(
        "Verify your email address to continue.",
        "Email not verified"
      );
    }

    if (options?.roles && !options.roles.includes(ctx.role)) return RaftResponse.notFound();

    return handler(request, context, ctx);
  });
}
