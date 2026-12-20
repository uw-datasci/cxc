import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ResumeApplication, type ResumeStepRow } from "@/components/portal/ResumeApplication";
import { NotOpenScreen } from "@/components/portal/NotOpenScreen";
import { clientConfig } from "@/config/client";
import { isPast } from "@/lib/utils/date";
import { requireUser } from "@/lib/auth/guard";
import { APPLICATION_ROUTES } from "@/lib/constants/application-form";
import {
  APPLICATION_STEPS_INFO,
  RESUME_SCREEN_COPY,
  type ApplicationStepNumber,
} from "@/lib/constants/application-steps";
import { applicationService } from "@/server/applications/applications.service";

export const metadata: Metadata = { title: RESUME_SCREEN_COPY.title };

const LAST_SAVED_FORMAT = new Intl.DateTimeFormat("en-CA", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Toronto",
});

/**
 * Entry point for a signed-in applicant ("My application", sign-in, email verification).
 * With no application yet it goes straight to Step 1, and once submitted to the
 * confirmation. A draft in progress gets the "Pick up where you left off" screen, whose
 * Continue leads to the first step with a required field still blank.
 */
export default async function ContinueApplicationPage() {
  const auth = await requireUser();
  if (!isPast(clientConfig.launchAt)) return <NotOpenScreen />;

  const application = await applicationService.getMine(auth.userId);
  if (!application) redirect(APPLICATION_ROUTES.personal);
  if (application.status === "submitted") redirect(APPLICATION_ROUTES.submitted);

  const missing = applicationService.missingFields(application);
  // Names (`profile.*`) and personal details are both asked for in Step 1.
  const personalLeft = missing.filter(
    (key) => key.startsWith("profile.") || key.startsWith("personal.")
  ).length;
  const questionsLeft = missing.filter((key) => key.startsWith("questions.")).length;

  const resumeStep: ApplicationStepNumber = personalLeft > 0 ? 1 : questionsLeft > 0 ? 2 : 3;
  const [personal, questions, review] = APPLICATION_STEPS_INFO;

  const steps: ResumeStepRow[] = [
    {
      number: personal.number,
      name: personal.name,
      href: APPLICATION_ROUTES.personal,
      complete: personalLeft === 0,
      detail: fieldsLeft(personalLeft),
    },
    {
      number: questions.number,
      name: questions.name,
      href: APPLICATION_ROUTES.questions,
      complete: questionsLeft === 0,
      detail: fieldsLeft(questionsLeft),
    },
    {
      number: review.number,
      name: review.name,
      href: APPLICATION_ROUTES.review,
      complete: false,
      detail: missing.length === 0 ? "Ready to submit" : "Finish the steps above first",
    },
  ];

  return (
    <ResumeApplication
      resumeStep={resumeStep}
      resumeHref={steps[resumeStep - 1].href}
      steps={steps}
      lastSaved={LAST_SAVED_FORMAT.format(new Date(application.updatedAt))}
    />
  );
}

function fieldsLeft(count: number): string {
  if (count === 0) return "Complete";
  return `${count} required ${count === 1 ? "field" : "fields"} left`;
}
