import { CheckIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

import { ApplicationStep } from "@/components/portal/ApplicationStep";
import { StepHeading } from "@/components/portal/StepHeader";
import { StepNav } from "@/components/portal/StepNav";
import {
  RESUME_SCREEN_COPY,
  type ApplicationStepNumber,
} from "@/lib/constants/application-steps";
import { cn } from "@/lib/utils";

export type ResumeStepRow = {
  number: ApplicationStepNumber;
  name: string;
  href: string;
  complete: boolean;
  detail: string;
};

/**
 * "Pick up where you left off": shown at `/apply/continue` to an applicant with a draft in
 * progress, so signing in doesn't drop them in the middle of a step. Laid out like a step
 * (progress bar, header, pinned nav); Continue goes to `resumeHref`, the first step with a
 * gap, and every step also has its own link.
 */
export function ResumeApplication({
  resumeStep,
  resumeHref,
  steps,
  lastSaved,
}: {
  resumeStep: ApplicationStepNumber;
  resumeHref: string;
  steps: readonly ResumeStepRow[];
  lastSaved: string;
}) {
  return (
    <ApplicationStep
      step={resumeStep}
      header={
        <StepHeading eyebrow={RESUME_SCREEN_COPY.eyebrow} title={RESUME_SCREEN_COPY.title} />
      }
      nav={<StepNav continueHref={resumeHref} />}
    >
      <p className="text-lg text-muted-foreground">
        Your progress is saved. Last saved {lastSaved}.
      </p>

      <ol className="mt-8 border-t border-border">
        {steps.map((step) => {
          const current = step.number === resumeStep;
          return (
            <li
              key={step.number}
              aria-current={current ? "step" : undefined}
              className="flex items-center gap-4 border-b border-border py-5"
            >
              <span aria-hidden className="flex size-6 shrink-0 items-center justify-center">
                {step.complete ? (
                  <CheckIcon weight="bold" className="size-5 text-primary" />
                ) : (
                  <span
                    className={cn("size-2.5 rotate-45", current ? "bg-primary" : "bg-border")}
                  />
                )}
              </span>

              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="font-mono text-sm tracking-widest text-muted-foreground uppercase">
                  Step {step.number}
                </p>
                <p className="text-lg font-bold">{step.name}</p>
                <p
                  className={cn(
                    "text-base",
                    step.complete ? "text-primary" : "text-muted-foreground"
                  )}
                >
                  {step.detail}
                </p>
              </div>

              <Link
                href={step.href}
                className="shrink-0 font-mono text-base text-primary underline underline-offset-2 hover:text-dark-blue"
              >
                {step.complete ? "Edit" : current ? "Resume" : "Open"}
                <span className="sr-only">: {step.name}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </ApplicationStep>
  );
}
