"use client";

import Image from "next/image";
import { useState } from "react";

import { authClient } from "@/lib/auth/client";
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

export function SocialButtons({
  callbackURL = "/",
  disabled,
  className,
  buttonClassName,
}: Readonly<SocialButtonsProps>) {
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function signInWith(provider: (typeof PROVIDERS)[number]["id"]) {
    setPending(provider);
    setError(null);

    const { error: signInError } = await authClient.signIn.social({ provider, callbackURL });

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
