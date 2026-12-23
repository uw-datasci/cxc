"use client";

import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";

import { ApplicationStep } from "@/components/portal/ApplicationStep";
import { DraftStatus } from "@/components/portal/DraftStatus";
import { PortalCheckbox } from "@/components/portal/PortalCheckbox";
import { PortalCheckboxGroup } from "@/components/portal/PortalCheckboxGroup";
import { PortalComboboxField } from "@/components/portal/PortalComboboxField";
import { PortalMultiSelectField } from "@/components/portal/PortalMultiSelectField";
import { PortalSelectField } from "@/components/portal/PortalSelectField";
import { PortalTextField } from "@/components/portal/PortalTextField";
import { ResumeUpload } from "@/components/portal/ResumeUpload";
import { StepNav } from "@/components/portal/StepNav";
import { ApplicationApiError } from "@/lib/api/applications";
import { authClient } from "@/lib/auth/client";
import {
  APPLICATION_ROUTES,
  DIETARY_OPTIONS,
  FEATURED_UNIVERSITIES,
  ETHNICITY_OPTIONS,
  GENDER_OPTIONS,
  HACKATHON_EXPERIENCE_LABELS,
  HACKATHONS_ATTENDED_OPTIONS,
  MAX_SHORT_LENGTH,
  SKILL_LABELS,
  TSHIRT_SIZE_OPTIONS,
  YEAR_OPTIONS,
} from "@/lib/constants/application-form";
import { COUNTRIES, HOST_COUNTRY } from "@/lib/constants/countries";
import { useStepDraft, type DraftSaveStatus } from "@/lib/hooks/useStepDraft";
import { cn } from "@/lib/utils";
import {
  AGE_MAX,
  AGE_MIN,
  isValidAge,
  isValidPhone,
  joinChoices,
  maxOtherDetailLength,
  OTHER_OPTION,
  PHONE_MAX_DIGITS,
  PHONE_MIN_DIGITS,
  splitChoices,
  type PersonalStep,
  type ProfileStep,
  type Skill,
} from "@/types/application";

const FORM_ID = "personal-details-form";
/** Every country, with the host country first (shown before the applicant types). */
const COUNTRY_OPTIONS = [
  HOST_COUNTRY,
  ...COUNTRIES.filter((country) => country !== HOST_COUNTRY),
];
/** Focus target for the resume field, whose input id is generated inside ResumeUpload. */
const RESUME_ANCHOR_ID = "resume";

/**
 * The personal step as edited in the form: blank text is `""`; the server stores `null`.
 * Age is edited as text too and sent as a number (see `draft` in the form).
 */
type PersonalValues = {
  [K in keyof Omit<PersonalStep, "resumeKey" | "dietaryRestrictions">]: PersonalStep[K] extends
    string | number | null
    ? string
    : PersonalStep[K];
} & { dietaryRestrictions: string[] };
type TextField = {
  [K in keyof PersonalValues]: PersonalValues[K] extends string ? K : never;
}[keyof PersonalValues];
type NameValues = { [K in keyof ProfileStep]: string };
type FieldErrors = Partial<
  Record<
    keyof PersonalValues | keyof NameValues | "universityOther" | "dietaryOther" | "resume",
    string
  >
>;

/** The names fields, as in the old sign-up form. */
const NAME_FIELDS: {
  field: keyof NameValues;
  label: string;
  autoComplete: string;
  required: boolean;
}[] = [
  { field: "firstName", label: "First name", autoComplete: "given-name", required: true },
  { field: "lastName", label: "Last name", autoComplete: "family-name", required: true },
  {
    field: "preferredName",
    label: "Preferred name",
    autoComplete: "nickname",
    required: false,
  },
];

/** Required fields in on-screen order, with the message shown when one is blank. */
const REQUIRED: [Exclude<keyof PersonalValues, "resumeSponsorConsent">, string][] = [
  ["phone", "Enter your phone number."],
  ["country", "Choose your country of residence."],
  ["university", "Enter your university."],
  ["program", "Enter your program."],
  ["yearOfStudy", "Choose your level of study."],
  ["age", "Enter your age."],
  ["dietaryRestrictions", "Choose your dietary restrictions, or “None”."],
  ["tshirtSize", "Choose a T-shirt size."],
  ["hackathonExperience", "Choose at least one option, or “None”."],
  ["hackathonsAttended", "Choose how many hackathons you’ve attended."],
  ["skills", "Choose at least one skill."],
  ["discord", "Enter your Discord username."],
  ["github", "Enter your GitHub username or profile link."],
];

function toNames(profile: ProfileStep | null): NameValues {
  return {
    firstName: profile?.firstName ?? "",
    lastName: profile?.lastName ?? "",
    preferredName: profile?.preferredName ?? "",
  };
}

function toValues(personal: PersonalStep | null): PersonalValues {
  return {
    phone: personal?.phone ?? "",
    country: personal?.country ?? "",
    // The dropdown choice only; an "Other" detail lives in its own state (see the form).
    university: splitChoices(personal?.university ?? null).choices[0] ?? "",
    program: personal?.program ?? "",
    yearOfStudy: personal?.yearOfStudy ?? "",
    age: personal?.age == null ? "" : String(personal.age),
    ethnicity: personal?.ethnicity ?? "",
    dietaryRestrictions: splitChoices(personal?.dietaryRestrictions ?? null).choices,
    gender: personal?.gender ?? "",
    tshirtSize: personal?.tshirtSize ?? "",
    hackathonExperience: personal?.hackathonExperience ?? [],
    hackathonsAttended: personal?.hackathonsAttended ?? "",
    skills: personal?.skills ?? [],
    discord: personal?.discord ?? "",
    github: personal?.github ?? "",
    linkedin: personal?.linkedin ?? "",
    xHandle: personal?.xHandle ?? "",
    resumeSponsorConsent: personal?.resumeSponsorConsent ?? false,
  };
}

function validate(
  names: NameValues,
  values: PersonalValues,
  universityOther: string,
  dietaryOther: string,
  resumeKey: string | null
): FieldErrors {
  const errors: FieldErrors = {};
  // Names come first on screen, so they're checked first: focus goes to the first error.
  if (!names.firstName.trim()) errors.firstName = "Enter your first name.";
  if (!names.lastName.trim()) errors.lastName = "Enter your last name.";
  for (const [field, message] of REQUIRED) {
    const value = values[field];
    const blank = typeof value === "string" ? value.trim() === "" : value.length === 0;
    if (blank) errors[field] = message;
    if (field === "phone" && !blank && !isValidPhone(values.phone)) {
      errors.phone = `Enter a phone number with ${PHONE_MIN_DIGITS} to ${PHONE_MAX_DIGITS} digits, including the country code.`;
    }
    if (field === "age" && !blank && !isValidAge(Number(values.age))) {
      errors.age = `Enter an age from ${AGE_MIN} to ${AGE_MAX}.`;
    }
    if (
      field === "university" &&
      values.university === OTHER_OPTION &&
      !universityOther.trim()
    ) {
      errors.universityOther = "Tell us your university.";
    }
    if (
      field === "dietaryRestrictions" &&
      values.dietaryRestrictions.includes(OTHER_OPTION) &&
      !dietaryOther.trim()
    ) {
      errors.dietaryOther = "Tell us your dietary restriction.";
    }
  }
  if (!resumeKey) errors.resume = "Upload your resume as a PDF.";
  return errors;
}

/** "None" can't be combined with another option, so picking either clears the other. */
function withoutConflictingNone<T extends string>(previous: T[], next: T[], none: T): T[] {
  if (next.includes(none) && !previous.includes(none)) return [none];
  return next.length > 1 ? next.filter((option) => option !== none) : next;
}

/** One line for two autosaving drafts: busy or failing if either is, else saved if either is. */
function combinedStatus(a: DraftSaveStatus, b: DraftSaveStatus): DraftSaveStatus {
  for (const status of ["saving", "error", "saved"] as const) {
    if (a === status || b === status) return status;
  }
  return "idle";
}

/**
 * Step 1 of the application: "About you" (Figma "Step 8" desktop / "Step 5" mobile), after
 * Step 0 created the account. It asks every applicant for their names (saved as the
 * `profile` step, so Google / GitHub sign-ups answer them too) and their personal details
 * (the `personal` step).
 *
 * Edits autosave as drafts; "Continue" checks the required fields, saves both steps, and
 * moves on to Step 2 (or back to the review when opened from it). The resume uploads on its
 * own as soon as a file is picked.
 */
export function PersonalDetailsForm({
  initialProfile,
  initial,
  returnToReview,
}: {
  initialProfile: ProfileStep | null;
  initial: PersonalStep | null;
  returnToReview: boolean;
}) {
  const router = useRouter();
  const [names, setNames] = useState(() => toNames(initialProfile));
  const [values, setValues] = useState(() => toValues(initial));
  // Kept apart from `values` so typing isn't trimmed mid-word; joined into the saved value.
  const [universityOther, setUniversityOther] = useState(
    () => splitChoices(initial?.university ?? null).detail
  );
  const [dietaryOther, setDietaryOther] = useState(
    () => splitChoices(initial?.dietaryRestrictions ?? null).detail
  );
  const [schools, setSchools] = useState<readonly string[]>([]);
  // The MLH list is large, so it loads after the form appears instead of with the page.
  useEffect(() => {
    void import("@/lib/constants/schools.json").then((module) => setSchools(module.default));
  }, []);
  const draft = useMemo(
    () => ({
      ...values,
      age: values.age === "" ? null : Number(values.age),
      university: joinChoices(values.university ? [values.university] : [], universityOther),
      dietaryRestrictions: joinChoices(values.dietaryRestrictions, dietaryOther),
    }),
    [values, universityOther, dietaryOther]
  );
  // The server refuses an age out of range, so one isn't autosaved; Continue flags it.
  const ageSavable = draft.age === null || isValidAge(draft.age);
  const [resumeKey, setResumeKey] = useState(initial?.resumeKey ?? null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const profileDraft = useStepDraft("profile", names);
  const personalDraft = useStepDraft("personal", draft, { enabled: ageSavable });
  const status = combinedStatus(profileDraft.status, personalDraft.status);

  function updateName(field: keyof NameValues, value: string) {
    setNames((current) => ({ ...current, [field]: value }));
    clearError(field);
  }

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

    const invalid = validate(names, values, universityOther, dietaryOther, resumeKey);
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
      await Promise.all([profileDraft.save(), personalDraft.save()]);
      // The account name was left blank at sign-up; keep it in step with the application so
      // the navbar shows it. Best effort: the application already holds the names.
      await authClient
        .updateUser({ name: `${names.firstName.trim()} ${names.lastName.trim()}` })
        .catch(() => undefined);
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
      step={1}
      nav={
        <StepNav
          backHref={returnToReview ? APPLICATION_ROUTES.review : undefined}
          formId={FORM_ID}
          pending={pending}
          pendingLabel="Saving"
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
        <FieldGroup legend="Your details">
          <div className="grid gap-4 sm:grid-cols-2">
            {NAME_FIELDS.map(({ field, label, autoComplete, required }) => (
              <PortalTextField
                key={field}
                id={field}
                label={label}
                autoComplete={autoComplete}
                required={required}
                maxLength={MAX_SHORT_LENGTH}
                value={names[field]}
                error={errors[field]}
                disabled={pending}
                onChange={(event) => updateName(field, event.target.value)}
              />
            ))}
            <PortalTextField
              {...text("phone")}
              label="Phone number"
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              // Only characters a phone number is written with; digits are counted on Continue.
              onChange={(event) =>
                update("phone", event.target.value.replace(/[^\d\s()+.-]/g, ""))
              }
            />
            <PortalComboboxField
              {...select("country")}
              label="Country of residence"
              required
              options={COUNTRIES}
              featured={COUNTRY_OPTIONS}
              startIcon={<MagnifyingGlassIcon />}
            />
          </div>
        </FieldGroup>

        <FieldGroup legend="Education">
          <div className="grid gap-4 sm:grid-cols-2">
            <PortalComboboxField
              {...select("university")}
              label="University"
              required
              options={schools}
              featured={FEATURED_UNIVERSITIES}
              pinnedOption={OTHER_OPTION}
              startIcon={<MagnifyingGlassIcon />}
            />
            {values.university === OTHER_OPTION && (
              <PortalTextField
                id="universityOther"
                label="Please specify your university"
                value={universityOther}
                maxLength={maxOtherDetailLength(MAX_SHORT_LENGTH, [])}
                required
                error={errors.universityOther}
                disabled={pending}
                onChange={(event) => {
                  setUniversityOther(event.target.value);
                  clearError("universityOther");
                }}
                className="sm:col-span-2"
              />
            )}
            <PortalTextField {...text("program")} label="Program" required />
            <PortalSelectField
              {...select("yearOfStudy")}
              label="Level of study"
              options={YEAR_OPTIONS}
              required
            />
            <PortalTextField
              {...text("age")}
              label="Age"
              required
              inputMode="numeric"
              autoComplete="off"
              maxLength={3}
              // Digits only, so the value is always a whole number or blank.
              onChange={(event) => update("age", event.target.value.replace(/\D/g, ""))}
            />
          </div>
        </FieldGroup>

        <FieldGroup legend="Personal details">
          <div className="grid gap-4 sm:grid-cols-2">
            <PortalSelectField
              {...select("ethnicity")}
              label="Ethnicity"
              options={ETHNICITY_OPTIONS}
            />
            <PortalMultiSelectField
              id="dietaryRestrictions"
              label="Dietary restrictions"
              options={DIETARY_OPTIONS}
              value={values.dietaryRestrictions}
              onValueChange={(next) =>
                update(
                  "dietaryRestrictions",
                  withoutConflictingNone(values.dietaryRestrictions, next, "None")
                )
              }
              required
              disabled={pending}
              error={errors.dietaryRestrictions}
            />
            {values.dietaryRestrictions.includes(OTHER_OPTION) && (
              <PortalTextField
                id="dietaryOther"
                label="Please specify your dietary restriction"
                value={dietaryOther}
                maxLength={maxOtherDetailLength(MAX_SHORT_LENGTH, values.dietaryRestrictions)}
                required
                error={errors.dietaryOther}
                disabled={pending}
                onChange={(event) => {
                  setDietaryOther(event.target.value);
                  clearError("dietaryOther");
                }}
                className="sm:col-span-2"
              />
            )}
            <PortalSelectField {...select("gender")} label="Gender" options={GENDER_OPTIONS} />
            <PortalSelectField
              {...select("tshirtSize")}
              label="T-shirt size"
              options={TSHIRT_SIZE_OPTIONS}
              required
            />
          </div>
        </FieldGroup>

        <div className="grid items-start gap-10 sm:grid-cols-2 sm:gap-4">
          <div className="flex flex-col gap-4">
            <PortalCheckboxGroup
              id="hackathonExperience"
              legend="Prior hackathon experience"
              options={HACKATHON_EXPERIENCE_LABELS}
              value={values.hackathonExperience}
              onValueChange={(next) =>
                update(
                  "hackathonExperience",
                  withoutConflictingNone(values.hackathonExperience, next, "none")
                )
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
        </div>

        <FieldGroup legend="Contact & Documents">
          <div className="grid gap-4 sm:grid-cols-2">
            <PortalTextField {...text("discord")} label="Discord" required autoComplete="off" />
            <PortalTextField {...text("github")} label="GitHub" required autoComplete="off" />
            <PortalTextField {...text("linkedin")} label="LinkedIn" autoComplete="off" />
            <PortalTextField {...text("xHandle")} label="X" autoComplete="off" />
          </div>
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
          <PortalCheckbox
            id="resumeSponsorConsent"
            checked={values.resumeSponsorConsent}
            disabled={pending}
            onCheckedChange={(checked) => update("resumeSponsorConsent", checked)}
          >
            I consent to CxC sharing my resume with event sponsors for recruiting and hiring
            opportunities.
          </PortalCheckbox>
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

/** A titled group of fields (Figma "Frame 220"/"Frame 228"), as in Step 0. */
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
