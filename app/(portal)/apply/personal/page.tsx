import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PersonalDetailsForm } from "@/components/portal/PersonalDetailsForm";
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

export const metadata: Metadata = { title: "About you" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * Step 1: names and personal details. Loads the saved draft so edits persist across visits.
 */
export default async function PersonalDetailsPage({ searchParams }: Props) {
  const auth = await requireUser();
  if (!isPast(clientConfig.launchAt)) return <NotOpenScreen />;

  const application = await applicationService.getMine(auth.userId);
  if (application?.status === "submitted") redirect(APPLICATION_ROUTES.submitted);

  const returnToReview = (await searchParams)[FROM_REVIEW_PARAM] === FROM_REVIEW_VALUE;

  return (
    <PersonalDetailsForm
      initialProfile={application?.profile ?? null}
      initial={application?.personal ?? null}
      returnToReview={returnToReview}
    />
  );
}
