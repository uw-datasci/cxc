import { RaftResponse } from "@uw-datasci/raft";
import { checkBotId } from "botid/server";

import { siteConfig } from "@/config/site";
import { auth } from "@/lib/auth/server";

const handler = auth.handler();

type AuthRoute = typeof handler.GET;

/** 404s while the pre-launch lockdown is on; proxy.ts already blocks /api, this is the backstop. */
function unlessComingSoon(route: AuthRoute): AuthRoute {
  return async (request, context) =>
    siteConfig.comingSoon ? RaftResponse.notFound() : route(request, context);
}

/**
 * Refuses requests Vercel BotID reports as bots. Every auth POST comes from our own pages,
 * which attach the BotID challenge (instrumentation-client.ts protects `/api/auth/*` POSTs),
 * so a scripted caller fails here before Neon Auth sees the credentials.
 *
 * In development `checkBotId()` always reports a human; it only enforces on Vercel.
 */
function unlessBot(route: AuthRoute): AuthRoute {
  return async (request, context) => {
    const { isBot } = await checkBotId();
    return isBot ? RaftResponse.forbidden("Request blocked.") : route(request, context);
  };
}

/**
 * Catch-all handler for every Neon Auth flow: sign-in, sign-up, sign-out,
 * OAuth callbacks, and session management.
 */
export const GET = unlessComingSoon(handler.GET);
export const POST = unlessComingSoon(unlessBot(handler.POST));
