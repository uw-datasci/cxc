"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircleIcon } from "@phosphor-icons/react";

import { authClient } from "@/lib/auth/client";
import { AUTH_ROUTES } from "@/lib/auth/routes";
import { savePendingProfile } from "@/lib/auth/pending-profile";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { OtpInput } from "./OtpInput";

/** Seconds to wait between resends, so a stuck user cannot hammer the mailer. */
const RESEND_COOLDOWN_SECONDS = 60;

const OTP_LENGTH = 6;

/**
 * The verification dialog of Step 1 (Figma "Step 1.2" / "Verify box") and, once the code is
 * accepted, its "Email confirmed" state (Figma "Step 1.3").
 *
 * It is always open and cannot be dismissed: the page behind it is only a backdrop, and
 * "Use a different email" is the way out.
 */
export function VerifyEmailForm({
  email,
  redirectTo = "/",
}: Readonly<{ email: string; redirectTo?: string }>) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const otp = String(new FormData(event.currentTarget).get("otp")).trim();
    // Each wrong guess spends one of the code's few attempts; don't send a partial one.
    if (otp.length < OTP_LENGTH) {
      setError(`Enter all ${OTP_LENGTH} digits of the code.`);
      setNotice(null);
      return;
    }

    setPending(true);
    setError(null);
    setNotice(null);

    const { data, error: verifyError } = await authClient.emailOtp.verifyEmail({ email, otp });

    if (verifyError) {
      // The server counts attempts against the stored code and burns it after
      // too many, so point at the resend rather than inviting endless guessing.
      setError(
        verifyError.code === "INVALID_OTP"
          ? "That code isn't right. Check the latest email, or send a new code."
          : (verifyError.message ?? "Could not verify that code.")
      );
      setPending(false);
      return;
    }

    /**
     * The guard reads `emailVerified` from the signed session-data cookie, and
     * trusts it for `sessionDataTtl` (60s) without asking the auth server. So
     * what matters here is not that the address is verified upstream — it is —
     * but that this browser stops holding a cookie which says otherwise.
     *
     * With `autoSignInAfterVerification` enabled, verifyEmail returns a token
     * and the proxy issues a fresh session cookie on that response, so the
     * guard sees the new value on the very next request. Note that a
     * `getSession({ disableCookieCache: true })` call does NOT achieve this:
     * it returns fresh data but sets no cookie, leaving the stale one in place.
     */
    if (data?.token) {
      // The first request that can see the verified session: save the Step 1 names.
      await savePendingProfile();
      setVerified(true);
      setPending(false);
      return;
    }

    /**
     * No token means no refreshed cookie — this browser would keep being sent
     * back here until the cached value aged out. Signing out and back in is
     * deterministic and, since the address is now verified, immediate. This is
     * a safety net: it should not trigger while autoSignInAfterVerification is
     * on, but it beats a redirect loop if that setting ever changes.
     */
    await authClient.signOut();
    router.push(AUTH_ROUTES.signIn);
    router.refresh();
  }

  function onContinue() {
    setPending(true);
    router.push(redirectTo);
    router.refresh();
  }

  async function onResend() {
    setResending(true);
    setError(null);
    setNotice(null);

    const { error: resendError } = await authClient.emailOtp.sendVerificationOtp({
      email,
      type: "email-verification",
    });

    if (resendError) {
      setError(resendError.message ?? "Could not send a new code.");
    } else {
      setNotice("Sent. Check your inbox — and your spam folder.");
      setCooldown(RESEND_COOLDOWN_SECONDS);
    }

    setResending(false);
  }

  async function onUseAnotherEmail() {
    await authClient.signOut();
    router.push(AUTH_ROUTES.signUp);
    router.refresh();
  }

  return (
    <Dialog open>
      <DialogContent
        showCloseButton={false}
        className="gap-0 p-6 sm:max-w-143 sm:p-10"
        // Not dismissable; see the component doc.
        onEscapeKeyDown={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
      >
        {verified ? (
          <div className="flex flex-col">
            <CheckCircleIcon
              aria-hidden
              weight="bold"
              className="size-20 self-center text-primary"
            />
            <DialogHeader className="mt-8 gap-0.5">
              <DialogTitle className="text-3xl leading-normal font-normal text-dark-grey">
                Email confirmed
              </DialogTitle>
              <DialogDescription className="text-lg">
                Your email is verified, please continue with the application.
              </DialogDescription>
            </DialogHeader>
            <Button
              autoFocus
              onClick={onContinue}
              disabled={pending}
              className="mt-7 h-14 w-full text-base sm:w-76.5"
            >
              {pending ? "Continuing…" : "Continue"}
            </Button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="flex flex-col">
            <DialogHeader className="gap-0.5">
              <DialogTitle
                id="verify-email-title"
                className="text-3xl leading-normal font-normal text-dark-grey"
              >
                Verify your email
              </DialogTitle>
              <DialogDescription className="text-lg">
                Enter the 6-digit code we sent to{" "}
                <span className="text-foreground">{email}</span>. It expires in 5 minutes.
              </DialogDescription>
            </DialogHeader>

            <OtpInput
              name="otp"
              length={OTP_LENGTH}
              labelledBy="verify-email-title"
              describedBy={error ? "verify-email-error" : undefined}
              invalid={Boolean(error)}
              disabled={pending}
              autoFocus
              className="mt-5"
            />

            <div className="mt-7.5 text-lg text-muted-foreground">
              <p>Didn&apos;t receive a code?</p>
              <button
                type="button"
                onClick={onResend}
                disabled={resending || cooldown > 0 || pending}
                className="font-bold text-primary underline underline-offset-2 hover:text-dark-blue disabled:text-muted-foreground disabled:no-underline"
              >
                {cooldown > 0
                  ? `Resend email in ${cooldown}s`
                  : resending
                    ? "Sending…"
                    : "Resend email"}
              </button>
            </div>

            {error ? (
              <p id="verify-email-error" role="alert" className="mt-4 text-sm text-destructive">
                {error}
              </p>
            ) : null}

            {notice ? (
              <p role="status" className="mt-4 text-sm text-muted-foreground">
                {notice}
              </p>
            ) : null}

            <Button
              type="submit"
              disabled={pending}
              className="mt-7.5 h-14 w-full text-base sm:w-76.5"
            >
              {pending ? "Verifying…" : "Confirm"}
            </Button>

            <button
              type="button"
              onClick={onUseAnotherEmail}
              disabled={pending}
              className="mt-4 self-start text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              Use a different email
            </button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
