import type { Metadata } from "next";

import { AuthScreen } from "@/components/auth/AuthScreen";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <AuthScreen
      eyebrow="Account recovery"
      title="Forgot your password?"
      description="Enter your email and we'll send a code you can use to set a new password."
    >
      <ForgotPasswordForm />
    </AuthScreen>
  );
}
