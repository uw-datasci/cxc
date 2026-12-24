import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ApplicationQuestionsForm } from "@/components/portal/ApplicationQuestionsForm";
import { NotOpenScreen } from "@/components/portal/NotOpenScreen";
import { clientConfig } from "@/config/client";
import { isPast } from "@/lib/utils/date";
import { requireUser } from "@/lib/auth/guard";
import {
  APPLICATION_ROUTES,
  FROM_REVIEW_PARAM,
  FROM_REVIEW_VALUE,
} from "@/lib/constants/application-form";
import { applicationService } from "@/server/applications/applications.service";

export const metadata: Metadata = { title: "Your story" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Step 2: application questions. Loads the saved draft so answers persist across visits. */
export default async function ApplicationQuestionsPage({ searchParams }: Props) {
  const auth = await requireUser();
  if (!isPast(clientConfig.launchAt)) return <NotOpenScreen />;

  const application = await applicationService.getMine(auth.userId);
  if (application?.status === "submitted") redirect(APPLICATION_ROUTES.submitted);

  const returnToReview = (await searchParams)[FROM_REVIEW_PARAM] === FROM_REVIEW_VALUE;

  return (
    <ApplicationQuestionsForm
      initial={application?.questions ?? null}
      returnToReview={returnToReview}
    />
  );
}
