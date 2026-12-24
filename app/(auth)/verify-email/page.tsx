import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AccountFields } from "@/components/auth/AccountFields";
import { VerifyEmailForm } from "@/components/auth/VerifyEmailForm";
import { ApplicationStepContent } from "@/components/portal/ApplicationStep";
import { StepNav } from "@/components/portal/StepNav";
import { getAuthContext } from "@/lib/auth/guard";
import { AUTH_ROUTES } from "@/lib/auth/routes";
import { APPLICATION_ROUTES } from "@/lib/constants/application-form";

export const metadata: Metadata = { title: "Verify your email" };

export default async function VerifyEmailPage() {
  /**
   * `getAuthContext()` rather than `requireUser()`, deliberately: requireUser
   * redirects unverified callers *to this page*, so calling it here would loop.
   * This is the one page that has to inspect the session by hand.
   */
  const ctx = await getAuthContext();
  if (!ctx) redirect(AUTH_ROUTES.signIn);
  if (ctx.emailVerified) redirect(APPLICATION_ROUTES.continue);

  return (
    <>
      {/* Step 0, inert, as the backdrop of the verification dialog (Figma "Step 1.2"). */}
      <ApplicationStepContent
        step={0}
        nav={<StepNav backHref={APPLICATION_ROUTES.welcome} pending />}
      >
        <AccountFields disabled />
      </ApplicationStepContent>
      <VerifyEmailForm email={ctx.email} redirectTo={APPLICATION_ROUTES.continue} />
    </>
  );
}
