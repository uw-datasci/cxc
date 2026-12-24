"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { authClient } from "@/lib/auth/client";
import { APPLICATION_ROUTES } from "@/lib/constants/application-form";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SocialButtonsProps {
  /** Where to land after the provider redirects back. */
  callbackURL?: string;
  disabled?: boolean;
  /** Layout of the button row, e.g. a two-column grid. Defaults to a stack. */
  className?: string;
  buttonClassName?: string;
}

const PROVIDERS = [
  { id: "google", label: "Continue with Google", logo: "/auth/google.svg" },
  { id: "github", label: "Continue with GitHub", logo: "/auth/github.svg" },
] as const;

/**
 * Message for the `?error=` code Better Auth appends to `errorCallbackURL` when the
 * provider round trip fails, or null when the page was not reached that way.
 */
function providerErrorMessage(code: string | null): string | null {
  if (!code) return null;
  if (code === "access_denied") return "Sign-in was cancelled.";
  if (code === "account_not_linked") {
    return "An account with this email already exists. Sign in with your email and password.";
  }
  return "Couldn't sign in with that provider. Try again.";
}

export function SocialButtons({
  callbackURL = APPLICATION_ROUTES.continue,
  disabled,
  className,
  buttonClassName,
}: Readonly<SocialButtonsProps>) {
  const [pending, setPending] = useState<string | null>(null);
  const searchParams = useSearchParams();
  // Read once: a retry clears it, and the stale ?error= in the URL must not bring it back.
  const [error, setError] = useState<string | null>(() =>
    providerErrorMessage(searchParams.get("error"))
  );

  async function signInWith(provider: (typeof PROVIDERS)[number]["id"]) {
    setPending(provider);
    setError(null);

    // A failed or cancelled round trip comes back to this page (sign-in or sign-up) with
    // ?error=, instead of the auth server's own error page.
    const { error: signInError } = await authClient.signIn.social({
      provider,
      callbackURL,
      errorCallbackURL: window.location.pathname,
    });

    // On success the browser is redirected, so this only runs on failure.
    if (signInError) {
      setError(signInError.message ?? "Could not sign in with that provider.");
      setPending(null);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className={cn("flex flex-col gap-2", className)}>
        {PROVIDERS.map((provider) => (
          <Button
            key={provider.id}
            type="button"
            variant="outline"
            disabled={disabled || pending !== null}
            onClick={() => signInWith(provider.id)}
            className={buttonClassName}
          >
            <Image
              src={provider.logo}
              alt=""
              width={16}
              height={16}
              className="size-4 shrink-0"
            />
            {pending === provider.id ? "Redirecting…" : provider.label}
          </Button>
        ))}
      </div>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
