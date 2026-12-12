"use client";

import { saveApplicationStep } from "@/lib/api/applications";
import type { ProfileStep } from "@/types/application";

/**
 * Hand-off of the Step 1 names from sign-up to email verification.
 *
 * Sign-up collects first / last / preferred name, but they belong to the application, not
 * the account (`signUp.email` only takes a display `name`). The application API is closed
 * to unverified users (`withAuth`), so the names wait in sessionStorage — this tab only,
 * gone when it closes — and are saved as the `profile` step once the email is verified.
 */
const STORAGE_KEY = "cxc:pending-profile";

export function stashPendingProfile(profile: ProfileStep): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Storage can be unavailable (private mode, quota). The account name still holds
    // the first and last name, so losing the stash is not fatal.
  }
}

/**
 * Saves the stashed names as the `profile` step, then forgets them. Never throws: a
 * failed save must not block the user from continuing with a verified account, and it
 * keeps the stash so the call can simply be made again (nothing retries it yet).
 */
export async function savePendingProfile(): Promise<void> {
  let profile: ProfileStep;
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (!stored) return;
    profile = JSON.parse(stored) as ProfileStep;
  } catch {
    return;
  }

  try {
    await saveApplicationStep("profile", { ...profile });
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Keep the stash; see above.
  }
}
