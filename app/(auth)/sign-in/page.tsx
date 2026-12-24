import type { Metadata } from "next";

import { AuthScreen } from "@/components/auth/AuthScreen";
import { SignInForm } from "@/components/auth/SignInForm";
import { redirectIfSignedIn } from "@/lib/auth/guard";
import { safeNextPath } from "@/lib/auth/routes";
import { APPLICATION_ROUTES } from "@/lib/constants/application-form";

export const metadata: Metadata = { title: "Sign in" };

/**
 * Lands in the application portal by default ("Continue application"). A `?next=` path
 * (see `signInHref`), e.g. from the navbar profile menu, returns there instead, for both
 * email and Google / GitHub sign-in.
 */
export default async function SignInPage({
  searchParams,
}: Readonly<{ searchParams: Promise<{ next?: string | string[] }> }>) {
  const { next } = await searchParams;
  const destination = safeNextPath(
    typeof next === "string" ? next : undefined,
    APPLICATION_ROUTES.continue
  );
  await redirectIfSignedIn(destination);

  const toApplication = destination === APPLICATION_ROUTES.continue;

  return (
    <AuthScreen
      eyebrow={toApplication ? "Continue application" : "Sign in"}
      title="Welcome back"
      description={
        toApplication
          ? "Sign in to pick up where you left off."
          : "Sign in to your CxC account."
      }
    >
      <SignInForm redirectTo={destination} />
    </AuthScreen>
  );
}
