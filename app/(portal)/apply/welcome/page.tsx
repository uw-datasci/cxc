import type { Metadata } from "next";

import { WelcomeScreen } from "@/components/portal/WelcomeScreen";
import { redirectIfSignedIn } from "@/lib/auth/guard";
import { APPLICATION_ROUTES } from "@/lib/constants/application-form";

export const metadata: Metadata = { title: "Welcome" };

/** Sign up or sign in. Someone already signed in skips straight to their application. */
export default async function ApplyWelcomePage() {
  await redirectIfSignedIn(APPLICATION_ROUTES.continue);

  return <WelcomeScreen />;
}
