import type { Metadata } from "next";

import { SignUpForm } from "@/components/auth/SignUpForm";
import { redirectIfSignedIn } from "@/lib/auth/guard";
import { APPLICATION_ROUTES } from "@/lib/constants/application-form";

export const metadata: Metadata = { title: "Sign up" };

export default async function SignUpPage() {
  await redirectIfSignedIn(APPLICATION_ROUTES.continue);

  return <SignUpForm />;
}
