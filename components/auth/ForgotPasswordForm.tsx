"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { authClient } from "@/lib/auth/client";
import { AUTH_ROUTES } from "@/lib/auth/routes";
import { Button } from "@/components/ui/button";
import { PortalTextField } from "@/components/portal/PortalTextField";

/**
 * Step one of password recovery: ask for the address, request a code.
 *
 * A code rather than a link: Neon requires a custom email provider for links,
 * and this project is still on the shared mailer.
 */
export function ForgotPasswordForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    const email = String(new FormData(event.currentTarget).get("email")).trim().toLowerCase();
    const { error: requestError } = await authClient.emailOtp.requestPasswordReset({ email });

    // The endpoint answers `{ success: true }` for an unknown address, so only a
    // send failure stops us — branching on the account existing would leak it.
    if (requestError) {
      setError("Could not send a code right now. Try again in a moment.");
      setPending(false);
      return;
    }

    // In the query string because the next screen has no session to read it from,
    // and unlike component state it survives a refresh.
    router.push(`${AUTH_ROUTES.resetPassword}?email=${encodeURIComponent(email)}`);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-8">
      <form method="post" onSubmit={onSubmit} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <PortalTextField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            required
            autoFocus
            disabled={pending}
          />
        </div>

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <Button type="submit" disabled={pending} className="h-14 w-full text-base sm:w-76.5">
          {pending ? "Sending code…" : "Send code"}
        </Button>
      </form>

      <p className="text-sm text-muted-foreground">
        Remembered it?{" "}
        <Link
          href={AUTH_ROUTES.signIn}
          className="font-bold text-primary underline underline-offset-2 hover:text-dark-blue"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
