"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { authClient } from "@/lib/auth/client";
import { AUTH_ROUTES } from "@/lib/auth/routes";
import { APPLICATION_ROUTES } from "@/lib/constants/application-form";
import { ApplicationStepContent } from "@/components/portal/ApplicationStep";
import { StepNav } from "@/components/portal/StepNav";
import { AccountFields, type AccountField, type AccountFieldErrors } from "./AccountFields";
import { AuthDivider } from "./AuthDivider";
import { SocialButtons } from "./SocialButtons";

const FORM_ID = "sign-up-form";

/** Matches the minimum enforced on reset (see ResetPasswordForm). */
const MIN_PASSWORD_LENGTH = 8;

/** A light shape check; the auth server is the real judge of an address. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type SignUpValues = Record<AccountField, string>;

function readValues(form: HTMLFormElement): SignUpValues {
  const data = new FormData(form);
  const text = (name: AccountField) => String(data.get(name) ?? "");
  return {
    email: text("email").trim(),
    // Not trimmed: spaces are legitimate password characters.
    password: text("password"),
    confirmPassword: text("confirmPassword"),
  };
}

function validate(values: SignUpValues): AccountFieldErrors {
  const errors: AccountFieldErrors = {};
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
 * Step 0, account creation: "Let's get started" (Figma "Step 1.1"). Renders the whole step,
 * not just the form, because "Continue" in the pinned {@link StepNav} submits it. Names are
 * not asked for here; Step 1 collects them from every applicant, social sign-ups included.
 */
export function SignUpForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<AccountFieldErrors>({});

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

    const { email, password } = values;
    // The account name stays blank until Step 1 asks for it (the navbar shows the email
    // meanwhile); PersonalDetailsForm copies the applicant's name onto the account.
    const { error: signUpError } = await authClient.signUp.email({ name: "", email, password });

    if (signUpError) {
      setError(signUpError.message ?? "Could not create that account.");
      setPending(false);
      return;
    }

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
    const name = (event.target as HTMLInputElement).name as AccountField;
    if (!fieldErrors[name]) return;
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  return (
    <ApplicationStepContent
      step={0}
      nav={
        <StepNav
          backHref={APPLICATION_ROUTES.welcome}
          formId={FORM_ID}
          pending={pending}
          pendingLabel="Creating account"
        />
      }
    >
      {/* noValidate: validate() gives per-field messages instead of browser bubbles. */}
      <form method="post" id={FORM_ID} onSubmit={onSubmit} onInput={onInput} noValidate>
        <AccountFields errors={fieldErrors} disabled={pending} />

        {error ? (
          <p role="alert" className="mt-6 text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </form>

      {/* Google / GitHub skip the form above; /apply/continue then picks the step. */}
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
