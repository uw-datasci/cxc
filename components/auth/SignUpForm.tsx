"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { authClient } from "@/lib/auth/client";
import { AUTH_ROUTES } from "@/lib/auth/routes";
import { APPLICATION_ROUTES } from "@/lib/constants/application-form";
import { stashPendingProfile } from "@/lib/auth/pending-profile";
import { ApplicationStepContent } from "@/components/portal/ApplicationStep";
import { StepNav } from "@/components/portal/StepNav";
import { AuthDivider } from "./AuthDivider";
import { ProfileFields, type ProfileField, type ProfileFieldErrors } from "./ProfileFields";
import { SocialButtons } from "./SocialButtons";

const FORM_ID = "sign-up-form";

/** Matches the minimum enforced on reset (see ResetPasswordForm). */
const MIN_PASSWORD_LENGTH = 8;

/** A light shape check; the auth server is the real judge of an address. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type SignUpValues = Record<ProfileField, string>;

function readValues(form: HTMLFormElement): SignUpValues {
  const data = new FormData(form);
  const text = (name: ProfileField) => String(data.get(name) ?? "");
  return {
    firstName: text("firstName").trim(),
    lastName: text("lastName").trim(),
    preferredName: text("preferredName").trim(),
    email: text("email").trim(),
    // Not trimmed: spaces are legitimate password characters.
    password: text("password"),
    confirmPassword: text("confirmPassword"),
  };
}

function validate(values: SignUpValues): ProfileFieldErrors {
  const errors: ProfileFieldErrors = {};
  if (!values.firstName) errors.firstName = "Enter your first name.";
  if (!values.lastName) errors.lastName = "Enter your last name.";
  if (!values.email) errors.email = "Enter your email address.";
  else if (!EMAIL_PATTERN.test(values.email)) errors.email = "Enter a valid email address.";
  if (values.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords don't match.";
  }
  return errors;
}

/**
 * Step 1 of the application: "Let's get started" (Figma "Step 1.1"). Renders the whole step,
 * not just the form, because "Continue" in the pinned {@link StepNav} submits it.
 */
export function SignUpForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ProfileFieldErrors>({});

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const values = readValues(event.currentTarget);
    const invalid = validate(values);
    setFieldErrors(invalid);
    const firstInvalid = Object.keys(invalid)[0];
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    setPending(true);
    setError(null);

    const { firstName, lastName, preferredName, email, password } = values;
    const { error: signUpError } = await authClient.signUp.email({
      name: `${firstName} ${lastName}`,
      email,
      password,
    });

    if (signUpError) {
      setError(signUpError.message ?? "Could not create that account.");
      setPending(false);
      return;
    }

    // Saved to the application once the address is verified; see pending-profile.ts.
    stashPendingProfile({ firstName, lastName, preferredName: preferredName || null });

    /**
     * Sign-up leaves the user signed in but unverified, so the code is
     * requested from here rather than by Neon's `sendVerificationEmailOnSignUp`
     * flag. Doing it in one place means a user never receives two codes — only
     * the newest one validates — and gives `/verify-email` a resend to offer.
     *
     * A failed send is deliberately not fatal: the account exists and the
     * session is live, so the useful place to recover is the verify screen,
     * which can resend. Blocking here would strand a real account behind an
     * error the user cannot act on.
     */
    await authClient.emailOtp.sendVerificationOtp({ email, type: "email-verification" });

    // No role provisioning needed: a user with no `user_role` row resolves to
    // the base `user` role in getAuthContext().
    router.push(AUTH_ROUTES.verifyEmail);
    router.refresh();
  }

  /** Clears a field's error as soon as the user edits it. */
  function onInput(event: React.FormEvent<HTMLFormElement>) {
    const name = (event.target as HTMLInputElement).name as ProfileField;
    if (!fieldErrors[name]) return;
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  return (
    <ApplicationStepContent
      step={1}
      nav={
        <StepNav
          backHref={APPLICATION_ROUTES.welcome}
          formId={FORM_ID}
          pending={pending}
          continueLabel={pending ? "Creating account…" : "Continue"}
        />
      }
    >
      {/* noValidate: validate() gives per-field messages instead of browser bubbles. */}
      <form id={FORM_ID} onSubmit={onSubmit} onInput={onInput} noValidate>
        <ProfileFields errors={fieldErrors} disabled={pending} />

        {error ? (
          <p role="alert" className="mt-6 text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </form>

      {/* Google / GitHub skip the form above; /apply/continue picks the step, and their
          names are asked for inline on review. */}
      <div className="mt-8 flex flex-col gap-8">
        <AuthDivider label="or" />
        <SocialButtons
          callbackURL={APPLICATION_ROUTES.continue}
          disabled={pending}
          className="grid gap-4 sm:grid-cols-2"
          buttonClassName="h-14 text-base"
        />
      </div>

      <p className="mt-8 text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={AUTH_ROUTES.signIn}
          className="font-bold text-primary underline underline-offset-2 hover:text-dark-blue"
        >
          Sign in
        </Link>
      </p>
    </ApplicationStepContent>
  );
}
