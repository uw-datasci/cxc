"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { PortalTextField } from "@/components/portal/PortalTextField";
import { SocialButtons } from "./SocialButtons";

export function SignInForm({ redirectTo = "/" }: Readonly<{ redirectTo?: string }>) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const { data, error: signInError } = await authClient.signIn.email({
      email,
      password: String(form.get("password")),
    });

    if (signInError) {
      // Deliberately generic: distinguishing "no such account" from "wrong
      // password" tells an attacker which emails are registered.
      setError("That email and password combination didn't work.");
      setPending(false);
      return;
    }

    /**
     * Someone who abandoned the flow at sign-up still has a real account and a
     * valid password, so they land here rather than at /sign-up. Send a fresh
     * code and take them to the verify screen: the one from sign-up has almost
     * certainly expired, and requireUser() would bounce them there anyway.
     */
    if (data && !data.user.emailVerified) {
      await authClient.emailOtp.sendVerificationOtp({ email, type: "email-verification" });
      router.push("/verify-email");
      router.refresh();
      return;
    }

    router.push(redirectTo);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-8">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <PortalTextField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            required
            disabled={pending}
          />
          <div className="flex flex-col gap-2">
            <PortalTextField
              id="password"
              label="Password"
              type="password"
              autoComplete="current-password"
              required
              disabled={pending}
            />
            <Link
              href="/forgot-password"
              className="self-end text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <Button type="submit" disabled={pending} className="h-14 w-full text-base sm:w-76.5">
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
          or
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <SocialButtons
        callbackURL={redirectTo}
        disabled={pending}
        className="grid gap-4 sm:grid-cols-2"
        buttonClassName="h-14 text-base"
      />

      <p className="text-sm text-muted-foreground">
        Don&apos;t have an account?{" "}
        <Link
          href="/sign-up"
          className="font-bold text-primary underline underline-offset-2 hover:text-dark-blue"
        >
          Sign up
        </Link>
      </p>
    </div>
  );
}
