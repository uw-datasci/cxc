import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ApplicationQuestionsForm } from "@/components/portal/ApplicationQuestionsForm";
import { NotOpenScreen } from "@/components/portal/NotOpenScreen";
import { requireUser } from "@/lib/auth/guard";
import {
  APPLICATION_ROUTES,
  FROM_REVIEW_PARAM,
  FROM_REVIEW_VALUE,
} from "@/lib/constants/application-form";
import { applicationService } from "@/server/applications/applications.service";

export const metadata: Metadata = { title: "Your story" };

/** Step 2: application questions. Loads the saved draft so answers persist across visits. */
export default async function ApplicationQuestionsPage({
  searchParams,
}: PageProps<"/apply/questions">) {
  const auth = await requireUser();
  const phase = applicationService.getPhase();
  if (phase === "not_open") return <NotOpenScreen phase={phase} />;

  const application = await applicationService.getMine(auth.userId);
  if (application?.status === "submitted") redirect(APPLICATION_ROUTES.submitted);
  if (phase === "closed") return <NotOpenScreen phase={phase} />;

  const returnToReview = (await searchParams)[FROM_REVIEW_PARAM] === FROM_REVIEW_VALUE;

  return (
    <ApplicationQuestionsForm
      initial={application?.questions ?? null}
      returnToReview={returnToReview}
    />
  );
}
