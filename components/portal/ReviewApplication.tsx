"use client";

import { CaretDownIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";

import { ApplicationStep } from "@/components/portal/ApplicationStep";
import { StepNav } from "@/components/portal/StepNav";
import { Button } from "@/components/ui/button";
import { ApplicationApiError, submitApplication } from "@/lib/api/applications";
import {
  APPLICATION_QUESTIONS,
  APPLICATION_ROUTES,
  FROM_REVIEW_PARAM,
  FROM_REVIEW_VALUE,
  HACKATHON_EXPERIENCE_LABELS,
  REQUIRED_FIELD_LABELS,
  SKILL_LABELS,
} from "@/lib/constants/application-form";
import { APPLICATION_STEPS_INFO } from "@/lib/constants/application-steps";
import { cn } from "@/lib/utils";
import type { Application, ApplicationStep as StepKey } from "@/types/application";

const FORM_ID = "review-application-form";
const MISSING_ALERT_ID = "review-missing";
/** BLUE outline button, as StepNav's "Go back". */
const OUTLINE_PRIMARY =
  "border-primary bg-card text-primary shadow-none hover:border-dark-blue hover:bg-card hover:text-dark-blue";

/** Where each reviewed step is edited. The `profile` names are edited with Step 1. */
const EDIT_HREF: Record<Exclude<StepKey, "profile">, string> = {
  personal: `${APPLICATION_ROUTES.personal}?${FROM_REVIEW_PARAM}=${FROM_REVIEW_VALUE}`,
  questions: `${APPLICATION_ROUTES.questions}?${FROM_REVIEW_PARAM}=${FROM_REVIEW_VALUE}`,
};

type Field = {
  label: string;
  value: string | null;
  /** Key in `missing`, for required fields. */
  requiredKey?: string;
  /** Spans both columns (long answers). */
  wide?: boolean;
};

/**
 * Step 3 of the application: "Review application" (Figma "Step 10" desktop / "Step 7"
 * mobile). Steps 1 and 2 are collapsible rows listing their answers, each linking back to
 * its page (which returns here). Step 1's row also shows the account email, read-only.
 * "Submit" submits through `POST /api/applications/submit`, then shows the confirmation
 * screen.
 */
export function ReviewApplication({
  application,
  email,
  missing: initialMissing,
}: {
  application: Application;
  email: string;
  /** Required fields still blank, as keyed by the submit endpoint. */
  missing: string[];
}) {
  const router = useRouter();
  const [missing, setMissing] = useState(initialMissing);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const missingRef = useRef<HTMLDivElement>(null);

  const { profile, personal, questions } = application;
  const missingIn = (...steps: StepKey[]) =>
    missing.filter((key) => steps.some((step) => key.startsWith(`${step}.`)));

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (missing.length > 0) {
      missingRef.current?.focus();
      return;
    }

    setPending(true);
    setError(null);
    try {
      await submitApplication();
      router.push(APPLICATION_ROUTES.submitted);
    } catch (caught) {
      setPending(false);
      if (caught instanceof ApplicationApiError) {
        if (caught.status === 409) {
          router.replace(APPLICATION_ROUTES.submitted);
          return;
        }
        if (caught.missing.length > 0) {
          setMissing(caught.missing);
          // Let the alert render before moving focus to it.
          requestAnimationFrame(() => missingRef.current?.focus());
          return;
        }
        setError(caught.message);
        return;
      }
      setError("We couldn’t submit your application. Please try again.");
    }
  }

  const personalFields: Field[] = [
    { label: "First name", value: profile.firstName, requiredKey: "profile.firstName" },
    { label: "Last name", value: profile.lastName, requiredKey: "profile.lastName" },
    { label: "Preferred name", value: profile.preferredName },
    { label: "Email", value: email },
    { label: "University", value: personal.university, requiredKey: "personal.university" },
    { label: "Program", value: personal.program, requiredKey: "personal.program" },
    {
      label: "Level of study",
      value: personal.yearOfStudy,
      requiredKey: "personal.yearOfStudy",
    },
    {
      label: "Age",
      value: personal.age === null ? null : String(personal.age),
      requiredKey: "personal.age",
    },
    { label: "Ethnicity", value: personal.ethnicity },
    {
      label: "Dietary restrictions",
      value: personal.dietaryRestrictions,
      requiredKey: "personal.dietaryRestrictions",
    },
    { label: "Gender", value: personal.gender },
    { label: "T-shirt size", value: personal.tshirtSize, requiredKey: "personal.tshirtSize" },
    {
      label: "Hackathons attended",
      value: personal.hackathonsAttended,
      requiredKey: "personal.hackathonsAttended",
    },
    {
      label: "Prior hackathon experience",
      value: list(
        personal.hackathonExperience.map((item) => HACKATHON_EXPERIENCE_LABELS[item])
      ),
      requiredKey: "personal.hackathonExperience",
      wide: true,
    },
    {
      label: "Your strongest skills",
      value: list(personal.skills.map((skill) => SKILL_LABELS[skill])),
      requiredKey: "personal.skills",
      wide: true,
    },
    { label: "Discord", value: personal.discord, requiredKey: "personal.discord" },
    { label: "GitHub", value: personal.github, requiredKey: "personal.github" },
    { label: "LinkedIn", value: personal.linkedin },
    { label: "X", value: personal.xHandle },
    {
      label: "Resume (PDF)",
      value: personal.resumeKey ? "Uploaded" : null,
      requiredKey: "personal.resumeKey",
    },
  ];

  const questionFields: Field[] = APPLICATION_QUESTIONS.map(({ key, prompt }, index) => ({
    label: `Question ${index + 1}: ${prompt}`,
    value: questions[key],
    requiredKey: `questions.${key}`,
    wide: true,
  }));

  return (
    <ApplicationStep
      step={3}
      nav={
        <StepNav
          backHref={APPLICATION_ROUTES.questions}
          formId={FORM_ID}
          pending={pending}
          continueLabel="Submit"
          pendingLabel="Submitting"
        />
      }
    >
      <form id={FORM_ID} onSubmit={onSubmit} className="flex flex-col gap-5">
        <p className="text-sm text-muted-foreground">
          Click into each step to review your answers before submission.
        </p>

        {missing.length > 0 && (
          <div
            ref={missingRef}
            id={MISSING_ALERT_ID}
            role="alert"
            tabIndex={-1}
            className="border-l-4 border-destructive bg-background p-4.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <p className="font-bold">Finish these required fields before submitting:</p>
            <ul className="mt-2 flex flex-col gap-1 text-sm">
              {missing.map((key) => (
                <li key={key}>{REQUIRED_FIELD_LABELS[key] ?? key}</li>
              ))}
            </ul>
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <ReviewSection
          step={1}
          defaultOpen={missingIn("profile", "personal").length > 0 || missing.length === 0}
          incomplete={missingIn("profile", "personal").length > 0}
        >
          <FieldGrid fields={personalFields} missing={missing} />
          <EditLink href={EDIT_HREF.personal} />
        </ReviewSection>

        <ReviewSection
          step={2}
          defaultOpen={missingIn("questions").length > 0}
          incomplete={missingIn("questions").length > 0}
        >
          <FieldGrid fields={questionFields} missing={missing} />
          <EditLink href={EDIT_HREF.questions} />
        </ReviewSection>
      </form>
    </ApplicationStep>
  );
}

/**
 * One collapsible step row (Figma "Frame 235"/"Frame 236"): a GREY bar with a MID GREY
 * bottom rule and a caret; open, it turns GRID GREY and lists the step's answers.
 */
function ReviewSection({
  step,
  defaultOpen,
  incomplete,
  children,
}: {
  step: 1 | 2;
  defaultOpen: boolean;
  incomplete: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const { name } = APPLICATION_STEPS_INFO[step - 1];

  return (
    <details
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      className="group border-b-[1.5px] border-muted-foreground bg-background open:bg-border"
    >
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4.5 py-4 text-base text-dark-grey outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <span>
          Step {step}: {name}
        </span>
        {incomplete && (
          <span className="font-mono text-xs tracking-widest text-destructive uppercase">
            Incomplete
          </span>
        )}
        <CaretDownIcon
          aria-hidden
          className="ml-auto size-5 shrink-0 text-foreground transition-transform duration-150 ease-out group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      <div className="flex flex-col gap-4 px-4.5 pb-4.5">{children}</div>
    </details>
  );
}

/** Label/value tiles (Figma "Frame 253"), two per row from `sm` up. */
function FieldGrid({ fields, missing }: { fields: Field[]; missing: string[] }) {
  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      {fields.map(({ label, value, requiredKey, wide }) => {
        const isMissing = requiredKey !== undefined && missing.includes(requiredKey);
        return (
          <div
            key={label}
            className={cn(
              "flex min-w-0 flex-col gap-1.25 bg-card px-2.75 py-2",
              wide && "sm:col-span-2"
            )}
          >
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd
              className={cn(
                "text-base break-words whitespace-pre-wrap",
                isMissing
                  ? "text-destructive"
                  : value
                    ? "text-dark-grey"
                    : "text-muted-foreground"
              )}
            >
              {isMissing ? "Required" : (value ?? "Not provided")}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function EditLink({ href }: { href: string }) {
  return (
    <Button asChild variant="outline" className={cn("self-start", OUTLINE_PRIMARY)}>
      <Link href={href}>
        <PencilSimpleIcon aria-hidden />
        Edit answers
      </Link>
    </Button>
  );
}

/** A comma-separated list, or `null` when empty. */
function list(items: string[]): string | null {
  return items.length > 0 ? items.join(", ") : null;
}
