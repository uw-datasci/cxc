import type { Metadata } from "next";

import { AuthScreen } from "@/components/auth/AuthScreen";
import { SignInForm } from "@/components/auth/SignInForm";
import { redirectIfSignedIn } from "@/lib/auth/guard";
import { APPLICATION_ROUTES } from "@/lib/constants/application-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage() {
  await redirectIfSignedIn(APPLICATION_ROUTES.continue);

  return (
    <AuthScreen
      eyebrow="Continue application"
      title="Welcome back"
      description="Sign in to pick up where you left off."
    >
      <SignInForm redirectTo={APPLICATION_ROUTES.continue} />
    </AuthScreen>
  );
}
