import { initBotId } from "botid/client/core";

/**
 * Vercel BotID: attaches an invisible challenge to the requests listed here, which the
 * server verifies with `checkBotId()` (app/api/auth/[...path]/route.ts).
 *
 * Every auth POST (sign-in, sign-up, email codes, password reset, social sign-in start,
 * sign-out, profile updates) is protected, so scripted credential stuffing, sign-up spam and
 * OTP email bombing are refused before they reach Neon Auth. Keep this `path` covering every
 * request that route's POST handler checks, or real users are reported as bots.
 */
initBotId({
  protect: [{ path: "/api/auth/*", method: "POST" }],
});
