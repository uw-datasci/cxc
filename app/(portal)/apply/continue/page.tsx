import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth/guard";
import { APPLICATION_ROUTES } from "@/lib/constants/application-form";
import { applicationService } from "@/server/applications/applications.service";
import type { Application } from "@/types/application";

/**
 * Entry point for a signed-in applicant ("Continue application", sign-in, email
 * verification): renders nothing and redirects to the step they left off at.
 */
export default async function ContinueApplicationPage() {
  const auth = await requireUser();
  const application = await applicationService.getMine(auth.userId);
  redirect(resumePath(application));
}

/**
 * The first step with a required field still blank. Names (`profile.*`) and personal
 * details are both asked for in Step 1, `/apply/personal`.
 */
function resumePath(application: Application | null): string {
  if (!application) return APPLICATION_ROUTES.personal;
  if (application.status === "submitted") return APPLICATION_ROUTES.submitted;

  const missing = applicationService.missingFields(application);
  if (missing.some((key) => key.startsWith("profile.") || key.startsWith("personal."))) {
    return APPLICATION_ROUTES.personal;
  }
  if (missing.some((key) => key.startsWith("questions."))) return APPLICATION_ROUTES.questions;
  return APPLICATION_ROUTES.review;
}
