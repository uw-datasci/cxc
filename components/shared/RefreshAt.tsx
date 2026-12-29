"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Lets the server's clock pass `at` too, and retries when this device's clock runs ahead. */
const RETRY_MS = 30_000;
const GRACE_MS = 1_000;
/** The longest delay `setTimeout` can hold (about 24 days). */
const MAX_DELAY_MS = 2 ** 31 - 1;

/** Refreshes the page's server content once `at` passes. What the user has typed is kept. */
export function RefreshAt({ at }: Readonly<{ at: string }>) {
  const router = useRouter();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const schedule = (delay: number) => {
      timer = setTimeout(
        () => {
          const left = new Date(at).getTime() - Date.now();
          if (left > 0) return schedule(left + GRACE_MS);
          router.refresh();
          schedule(RETRY_MS);
        },
        Math.min(delay, MAX_DELAY_MS)
      );
    };
    schedule(Math.max(new Date(at).getTime() - Date.now(), 0) + GRACE_MS);
    return () => clearTimeout(timer);
  }, [at, router]);

  return null;
}
