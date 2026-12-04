"use client";

import { CaretDownIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";

import { ApplicationStep } from "@/components/portal/ApplicationStep";
import { PortalTextField } from "@/components/portal/PortalTextField";
import { StepNav } from "@/components/portal/StepNav";
import { Button } from "@/components/ui/button";
import {
  ApplicationApiError,
  saveApplicationStep,
  submitApplication,
} from "@/lib/api/applications";
import {
  APPLICATION_QUESTIONS,
  APPLICATION_ROUTES,
  FROM_REVIEW_PARAM,
  FROM_REVIEW_VALUE,
  HACKATHON_EXPERIENCE_LABELS,
  MAX_SHORT_LENGTH,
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
 * Step 4 of the application: "Review application" (Figma "Step 10" desktop / "Step 7"
 * mobile). Each earlier step is a collapsible row listing its answers, with a way back to
 * edit it: Steps 2 and 3 link to their pages (and return here), and Step 1's names are
 * edited inline, since Step 1 itself is account creation. "Submit application" submits
 * through `POST /api/applications/submit`, then shows the confirmation screen.
 */
export function ReviewApplication({
  application: initialApplication,
  email,
  missing: initialMissing,
}: {
  application: Application;
  email: string;
  /** Required fields still blank, as keyed by the submit endpoint. */
  missing: string[];
}) {
  const router = useRouter();
  const [application, setApplication] = useState(initialApplication);
  const [missing, setMissing] = useState(initialMissing);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const missingRef = useRef<HTMLDivElement>(null);

  const { personal, questions } = application;
  const missingIn = (step: StepKey) => missing.filter((key) => key.startsWith(`${step}.`));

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

  function onProfileSaved(next: Application) {
    setApplication(next);
    // Profile fields that are now filled in are no longer missing.
    setMissing((current) =>
      current.filter((key) => {
        if (key === "profile.firstName") return !next.profile.firstName;
        if (key === "profile.lastName") return !next.profile.lastName;
        return true;
      })
    );
  }

  const personalFields: Field[] = [
    { label: "University", value: personal.university, requiredKey: "personal.university" },
    { label: "Program", value: personal.program, requiredKey: "personal.program" },
    { label: "Year", value: personal.yearOfStudy, requiredKey: "personal.yearOfStudy" },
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
      step={4}
      nav={
        <StepNav
          backHref={APPLICATION_ROUTES.questions}
          formId={FORM_ID}
          pending={pending}
          continueLabel={pending ? "Submitting…" : "Submit"}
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
          defaultOpen={missingIn("profile").length > 0 || missing.length === 0}
          incomplete={missingIn("profile").length > 0}
        >
          <ProfileReview
            application={application}
            email={email}
            missing={missing}
            onSaved={onProfileSaved}
          />
        </ReviewSection>

        <ReviewSection
          step={2}
          defaultOpen={missingIn("personal").length > 0}
          incomplete={missingIn("personal").length > 0}
        >
          <FieldGrid fields={personalFields} missing={missing} />
          <EditLink href={EDIT_HREF.personal} />
        </ReviewSection>

        <ReviewSection
          step={3}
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
  step: 1 | 2 | 3;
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

/**
 * Step 1's answers. Step 1 is the sign-up form, which can't be revisited once the account
 * exists, so the names are edited here; the email belongs to the account and is read-only.
 */
function ProfileReview({
  application,
  email,
  missing,
  onSaved,
}: {
  application: Application;
  email: string;
  missing: string[];
  onSaved: (application: Application) => void;
}) {
  const { profile } = application;
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<{ firstName?: string; lastName?: string }>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [values, setValues] = useState({
    firstName: profile.firstName ?? "",
    lastName: profile.lastName ?? "",
    preferredName: profile.preferredName ?? "",
  });

  function startEditing() {
    setValues({
      firstName: profile.firstName ?? "",
      lastName: profile.lastName ?? "",
      preferredName: profile.preferredName ?? "",
    });
    setErrors({});
    setSaveError(null);
    setEditing(true);
  }

  async function save() {
    const invalid: typeof errors = {};
    if (!values.firstName.trim()) invalid.firstName = "Enter your first name.";
    if (!values.lastName.trim()) invalid.lastName = "Enter your last name.";
    setErrors(invalid);
    const firstInvalid = Object.keys(invalid)[0];
    if (firstInvalid) {
      document.getElementById(`review-${firstInvalid}`)?.focus();
      return;
    }

    setSaving(true);
    setSaveError(null);
    try {
      onSaved(await saveApplicationStep("profile", values));
      setEditing(false);
    } catch (caught) {
      setSaveError(
        caught instanceof ApplicationApiError
          ? caught.message
          : "We couldn’t save your name. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <>
        <FieldGrid
          missing={missing}
          fields={[
            { label: "First name", value: profile.firstName, requiredKey: "profile.firstName" },
            { label: "Last name", value: profile.lastName, requiredKey: "profile.lastName" },
            { label: "Preferred name", value: profile.preferredName },
            { label: "Email", value: email },
          ]}
        />
        <Button
          type="button"
          variant="outline"
          onClick={startEditing}
          className={cn("self-start", OUTLINE_PRIMARY)}
        >
          <PencilSimpleIcon aria-hidden />
          Edit name
        </Button>
      </>
    );
  }

  // Not a nested <form> (this sits inside the review form); Enter is handled by hand.
  return (
    <div
      className="flex flex-col gap-4"
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
          event.preventDefault();
          void save();
        }
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {(
          [
            ["firstName", "First name", true, "given-name"],
            ["lastName", "Last name", true, "family-name"],
            ["preferredName", "Preferred name", false, "nickname"],
          ] as const
        ).map(([field, label, required, autoComplete]) => (
          <PortalTextField
            key={field}
            id={`review-${field}`}
            label={label}
            required={required}
            autoComplete={autoComplete}
            maxLength={MAX_SHORT_LENGTH}
            value={values[field]}
            disabled={saving}
            error={field === "preferredName" ? undefined : errors[field]}
            inputClassName="bg-card"
            onChange={(event) => {
              const value = event.target.value;
              setValues((current) => ({ ...current, [field]: value }));
            }}
          />
        ))}
      </div>

      {saveError && (
        <p role="alert" className="text-sm text-destructive">
          {saveError}
        </p>
      )}

      <div className="flex gap-3">
        {/* Outline, not filled: "Submit" stays the one primary action of the view. */}
        <Button
          type="button"
          variant="outline"
          onClick={save}
          disabled={saving}
          aria-busy={saving || undefined}
          className={OUTLINE_PRIMARY}
        >
          {saving ? "Saving…" : "Save name"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => setEditing(false)}
          disabled={saving}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}

/** A comma-separated list, or `null` when empty. */
function list(items: string[]): string | null {
  return items.length > 0 ? items.join(", ") : null;
}
