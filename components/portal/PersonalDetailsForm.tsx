"use client";

import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent, type ReactNode } from "react";

import { ApplicationStep } from "@/components/portal/ApplicationStep";
import { DraftStatus } from "@/components/portal/DraftStatus";
import { PortalCheckboxGroup } from "@/components/portal/PortalCheckboxGroup";
import { PortalSelectField } from "@/components/portal/PortalSelectField";
import { PortalTextField } from "@/components/portal/PortalTextField";
import { ResumeUpload } from "@/components/portal/ResumeUpload";
import { StepNav } from "@/components/portal/StepNav";
import { ApplicationApiError } from "@/lib/api/applications";
import {
  APPLICATION_ROUTES,
  DIETARY_OPTIONS,
  ETHNICITY_OPTIONS,
  GENDER_OPTIONS,
  HACKATHON_EXPERIENCE_LABELS,
  HACKATHONS_ATTENDED_OPTIONS,
  MAX_SHORT_LENGTH,
  SKILL_LABELS,
  TSHIRT_SIZE_OPTIONS,
  UNIVERSITY_SUGGESTIONS,
  YEAR_OPTIONS,
} from "@/lib/constants/application-form";
import { useStepDraft } from "@/lib/hooks/useStepDraft";
import { cn } from "@/lib/utils";
import type { HackathonExperience, PersonalStep, Skill } from "@/types/application";

const FORM_ID = "personal-details-form";
/** Focus target for the resume field, whose input id is generated inside ResumeUpload. */
const RESUME_ANCHOR_ID = "resume";

/** Step 2 as edited in the form: blank text is `""`; the server stores it as `null`. */
type PersonalValues = {
  [K in keyof Omit<PersonalStep, "resumeKey">]: PersonalStep[K] extends string | null
    ? string
    : PersonalStep[K];
};
type TextField = {
  [K in keyof PersonalValues]: PersonalValues[K] extends string ? K : never;
}[keyof PersonalValues];
type FieldErrors = Partial<Record<keyof PersonalValues | "resume", string>>;

/** Required fields in on-screen order, with the message shown when one is blank. */
const REQUIRED: [keyof PersonalValues, string][] = [
  ["university", "Enter your university."],
  ["program", "Enter your program."],
  ["yearOfStudy", "Choose your year."],
  ["dietaryRestrictions", "Choose your dietary restrictions, or “None”."],
  ["tshirtSize", "Choose a T-shirt size."],
  ["hackathonExperience", "Choose at least one option, or “None”."],
  ["hackathonsAttended", "Choose how many hackathons you’ve attended."],
  ["skills", "Choose at least one skill."],
  ["discord", "Enter your Discord username."],
  ["github", "Enter your GitHub username or profile link."],
];

function toValues(personal: PersonalStep | null): PersonalValues {
  return {
    university: personal?.university ?? "",
    program: personal?.program ?? "",
    yearOfStudy: personal?.yearOfStudy ?? "",
    ethnicity: personal?.ethnicity ?? "",
    dietaryRestrictions: personal?.dietaryRestrictions ?? "",
    gender: personal?.gender ?? "",
    tshirtSize: personal?.tshirtSize ?? "",
    hackathonExperience: personal?.hackathonExperience ?? [],
    hackathonsAttended: personal?.hackathonsAttended ?? "",
    skills: personal?.skills ?? [],
    discord: personal?.discord ?? "",
    github: personal?.github ?? "",
    linkedin: personal?.linkedin ?? "",
    xHandle: personal?.xHandle ?? "",
  };
}

function validate(values: PersonalValues, resumeKey: string | null): FieldErrors {
  const errors: FieldErrors = {};
  for (const [field, message] of REQUIRED) {
    const value = values[field];
    const blank = typeof value === "string" ? value.trim() === "" : value.length === 0;
    if (blank) errors[field] = message;
  }
  if (!resumeKey) errors.resume = "Upload your resume as a PDF.";
  return errors;
}

/** "None" can't be combined with a role (the server rejects it), so each clears the other. */
function nextExperience(
  previous: HackathonExperience[],
  next: HackathonExperience[]
): HackathonExperience[] {
  if (next.includes("none") && !previous.includes("none")) return ["none"];
  return next.length > 1 ? next.filter((option) => option !== "none") : next;
}

/**
 * Step 2 of the application: "About you" (Figma "Step 8" desktop / "Step 5" mobile).
 *
 * Edits autosave as a draft; "Continue" checks the required fields, saves, and moves on to
 * Step 3 (or back to the review when opened from it). The resume uploads on its own as soon
 * as a file is picked.
 */
export function PersonalDetailsForm({
  initial,
  returnToReview,
}: {
  initial: PersonalStep | null;
  returnToReview: boolean;
}) {
  const router = useRouter();
  const universityListId = useId();
  const [values, setValues] = useState(() => toValues(initial));
  const [resumeKey, setResumeKey] = useState(initial?.resumeKey ?? null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const { status, save } = useStepDraft("personal", values);

  function update<K extends keyof PersonalValues>(field: K, value: PersonalValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    clearError(field);
  }

  function clearError(field: keyof FieldErrors) {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  /** Props shared by the free-text fields. */
  function text(field: TextField) {
    return {
      id: field,
      value: values[field],
      maxLength: MAX_SHORT_LENGTH,
      error: errors[field],
      disabled: pending,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
        update(field, event.target.value),
    };
  }

  /** Props shared by the dropdowns. */
  function select(field: TextField) {
    return {
      id: field,
      value: values[field],
      error: errors[field],
      disabled: pending,
      onValueChange: (value: string) => update(field, value),
    };
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const invalid = validate(values, resumeKey);
    setErrors(invalid);
    const firstInvalid = Object.keys(invalid)[0];
    if (firstInvalid) {
      const target = firstInvalid === "resume" ? RESUME_ANCHOR_ID : firstInvalid;
      document.getElementById(target)?.focus();
      return;
    }

    setPending(true);
    setFormError(null);
    try {
      await save();
      router.push(returnToReview ? APPLICATION_ROUTES.review : APPLICATION_ROUTES.questions);
    } catch (error) {
      setFormError(
        error instanceof ApplicationApiError
          ? error.message
          : "We couldn’t save your details. Please try again."
      );
      setPending(false);
    }
  }

  return (
    <ApplicationStep
      step={2}
      nav={
        <StepNav
          backHref={returnToReview ? APPLICATION_ROUTES.review : undefined}
          formId={FORM_ID}
          pending={pending}
          continueLabel={pending ? "Saving…" : "Continue"}
        />
      }
    >
      {/* noValidate: validate() gives per-field messages instead of browser bubbles. */}
      <form
        id={FORM_ID}
        onSubmit={onSubmit}
        noValidate
        className="flex flex-col gap-10 lg:gap-7.25"
      >
        <FieldGroup legend="Education">
          <div className="grid gap-4 sm:grid-cols-2">
            <PortalTextField
              {...text("university")}
              label="University"
              required
              autoComplete="organization"
              list={universityListId}
              startIcon={<MagnifyingGlassIcon />}
            />
            <datalist id={universityListId}>
              {UNIVERSITY_SUGGESTIONS.map((university) => (
                <option key={university} value={university} />
              ))}
            </datalist>
            <PortalTextField {...text("program")} label="Program" required />
          </div>
          <PortalSelectField
            {...select("yearOfStudy")}
            label="Year"
            options={YEAR_OPTIONS}
            required
            className="sm:w-41.5"
          />
        </FieldGroup>

        <FieldGroup legend="Personal details">
          <div className="grid gap-4 sm:grid-cols-2">
            <PortalSelectField
              {...select("ethnicity")}
              label="Ethnicity"
              options={ETHNICITY_OPTIONS}
            />
            <PortalSelectField
              {...select("dietaryRestrictions")}
              label="Dietary restrictions"
              options={DIETARY_OPTIONS}
              required
            />
            <PortalSelectField {...select("gender")} label="Gender" options={GENDER_OPTIONS} />
            <PortalSelectField
              {...select("tshirtSize")}
              label="T-shirt size"
              options={TSHIRT_SIZE_OPTIONS}
              required
            />
          </div>
        </FieldGroup>

        <div className="flex flex-col gap-4">
          <PortalCheckboxGroup
            id="hackathonExperience"
            legend="Prior hackathon experience"
            options={HACKATHON_EXPERIENCE_LABELS}
            value={values.hackathonExperience}
            onValueChange={(next) =>
              update("hackathonExperience", nextExperience(values.hackathonExperience, next))
            }
            required
            disabled={pending}
            error={errors.hackathonExperience}
          />
          <PortalSelectField
            {...select("hackathonsAttended")}
            label="Hackathons attended"
            options={HACKATHONS_ATTENDED_OPTIONS}
            required
            className="sm:w-64.5"
          />
        </div>

        <PortalCheckboxGroup
          id="skills"
          legend="Your strongest skills"
          options={SKILL_LABELS}
          value={values.skills}
          onValueChange={(next: Skill[]) => update("skills", next)}
          required
          disabled={pending}
          error={errors.skills}
        />

        <FieldGroup legend="Contact & Documents" className="sm:max-w-88.5">
          <PortalTextField {...text("discord")} label="Discord" required autoComplete="off" />
          <PortalTextField {...text("github")} label="GitHub" required autoComplete="off" />
          <PortalTextField {...text("linkedin")} label="LinkedIn" autoComplete="off" />
          <PortalTextField {...text("xHandle")} label="X" autoComplete="off" />
          <div id={RESUME_ANCHOR_ID} tabIndex={-1} className="outline-none">
            <ResumeUpload
              resumeKey={resumeKey}
              required
              error={errors.resume}
              onUploaded={(application) => {
                setResumeKey(application.personal.resumeKey);
                clearError("resume");
              }}
            />
          </div>
        </FieldGroup>

        <div className="flex flex-col gap-3">
          {formError && (
            <p role="alert" className="text-sm text-destructive">
              {formError}
            </p>
          )}
          <DraftStatus status={status} />
        </div>
      </form>
    </ApplicationStep>
  );
}

/** A titled group of fields (Figma "Frame 220"/"Frame 228"), as in Step 1. */
function FieldGroup({
  legend,
  className,
  children,
}: {
  legend: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <fieldset className={cn("flex min-w-0 flex-col gap-4", className)}>
      <legend className="mb-4 text-header-small text-dark-grey">{legend}</legend>
      {children}
    </fieldset>
  );
}
