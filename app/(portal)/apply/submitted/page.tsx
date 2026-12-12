import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SubmittedScreen } from "@/components/portal/SubmittedScreen";
import { requireUser } from "@/lib/auth/guard";
import { APPLICATION_ROUTES } from "@/lib/constants/application-form";
import { applicationService } from "@/server/applications/applications.service";

export const metadata: Metadata = { title: "Application submitted" };

/** Confirmation shown once the application is submitted; drafts go back to the review. */
export default async function ApplicationSubmittedPage() {
  const auth = await requireUser();
  const application = await applicationService.getMine(auth.userId);
  if (!application) redirect(APPLICATION_ROUTES.personal);
  if (application.status !== "submitted") redirect(APPLICATION_ROUTES.review);

  return <SubmittedScreen />;
}
