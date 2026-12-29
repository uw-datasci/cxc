import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PersonalDetailsForm } from "@/components/portal/PersonalDetailsForm";
import { NotOpenScreen } from "@/components/portal/NotOpenScreen";
import { requireUser } from "@/lib/auth/guard";
import {
  APPLICATION_ROUTES,
  FROM_REVIEW_PARAM,
  FROM_REVIEW_VALUE,
} from "@/lib/constants/application-form";
import { applicationService } from "@/server/applications/applications.service";

export const metadata: Metadata = { title: "About you" };

/**
 * Step 1: names and personal details. Loads the saved draft so edits persist across visits.
 */
export default async function PersonalDetailsPage({
  searchParams,
}: PageProps<"/apply/personal">) {
  const auth = await requireUser();
  const phase = applicationService.getPhase();
  if (phase === "not_open") return <NotOpenScreen phase={phase} />;

  const application = await applicationService.getMine(auth.userId);
  if (application?.status === "submitted") redirect(APPLICATION_ROUTES.submitted);
  if (phase === "closed") return <NotOpenScreen phase={phase} />;

  const returnToReview = (await searchParams)[FROM_REVIEW_PARAM] === FROM_REVIEW_VALUE;

  return (
    <PersonalDetailsForm
      initialProfile={application?.profile ?? null}
      initial={application?.personal ?? null}
      returnToReview={returnToReview}
    />
  );
}
