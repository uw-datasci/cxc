import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ReviewApplication } from "@/components/portal/ReviewApplication";
import { NotOpenScreen } from "@/components/portal/NotOpenScreen";
import { requireUser } from "@/lib/auth/guard";
import { APPLICATION_ROUTES } from "@/lib/constants/application-form";
import { applicationService } from "@/server/applications/applications.service";

export const metadata: Metadata = { title: "Review application" };

/** Step 3: review & submit. */
export default async function ReviewApplicationPage() {
  const auth = await requireUser();
  const phase = applicationService.getPhase();
  if (phase === "not_open") return <NotOpenScreen phase={phase} />;

  const application = await applicationService.getMine(auth.userId);
  if (application?.status === "submitted") redirect(APPLICATION_ROUTES.submitted);
  if (phase === "closed") return <NotOpenScreen phase={phase} />;
  if (!application) redirect(APPLICATION_ROUTES.personal);

  return (
    <ReviewApplication
      application={application}
      email={auth.email}
      missing={applicationService.missingFields(application)}
    />
  );
}
