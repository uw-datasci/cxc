import type { Metadata } from "next";

import { AuthScreen } from "@/components/auth/AuthScreen";
import { SignInForm } from "@/components/auth/SignInForm";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <AuthScreen
      eyebrow="Continue application"
      title="Welcome back"
      description="Sign in to pick up where you left off."
    >
      <SignInForm />
    </AuthScreen>
  );
}
