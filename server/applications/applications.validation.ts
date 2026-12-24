import { COUNTRIES } from "@/lib/constants/countries";
import {
  AGE_MAX,
  AGE_MIN,
  ANSWER_CHARACTER_LIMITS,
  HACKATHON_EXPERIENCE,
  hasUnfinishedOther,
  SKILLS,
  countCharacters,
  isValidAge,
  isValidPhone,
  PHONE_CHARACTERS,
  type Application,
  type ApplicationAgreements,
  type ApplicationStep,
  type HackathonExperience,
  type QuestionsStep,
  type Skill,
} from "@/types/application";

import type { Parsed, StepValues } from "./applications.types";

/** Short single-line fields (names, dropdown values, handles). */
const MAX_SHORT_LENGTH = 200;
/** Hard cap on a free-text answer's raw length, checked before the per-question limit. */
const MAX_ANSWER_CHARS = 4000;

type Input = Record<string, unknown>;

/** Thrown inside the parsers only; always caught in {@link parseStep}. */
class FieldError extends Error {}

const PARSERS: { [S in ApplicationStep]: (input: Input) => StepValues[S] } = {
  profile: (input) => ({
    firstName: optionalText(input, "firstName"),
    lastName: optionalText(input, "lastName"),
    preferredName: optionalText(input, "preferredName"),
  }),

  personal: (input) => {
    const hackathonExperience = optionalOptions(
      input,
      "hackathonExperience",
      HACKATHON_EXPERIENCE
    ) as HackathonExperience[];
    if (hackathonExperience.includes("none") && hackathonExperience.length > 1) {
      throw new FieldError('hackathonExperience cannot combine "none" with other options.');
    }

    return {
      phone: optionalPhone(input, "phone"),
      country: optionalChoice(input, "country", COUNTRIES),
      university: optionalText(input, "university"),
      program: optionalText(input, "program"),
      yearOfStudy: optionalText(input, "yearOfStudy"),
      age: optionalAge(input, "age"),
      ethnicity: optionalText(input, "ethnicity"),
      dietaryRestrictions: optionalText(input, "dietaryRestrictions"),
      gender: optionalText(input, "gender"),
      tshirtSize: optionalText(input, "tshirtSize"),
      hackathonExperience,
      hackathonsAttended: optionalText(input, "hackathonsAttended"),
      skills: optionalOptions(input, "skills", SKILLS) as Skill[],
      discord: optionalText(input, "discord"),
      github: optionalText(input, "github"),
      linkedin: optionalText(input, "linkedin"),
      xHandle: optionalText(input, "xHandle"),
      resumeSponsorConsent: optionalBoolean(input, "resumeSponsorConsent"),
    };
  },

  questions: (input) => ({
    project: optionalAnswer(input, "project"),
    aiHallucination: optionalAnswer(input, "aiHallucination"),
    prompt: optionalAnswer(input, "prompt"),
    cxcName: optionalAnswer(input, "cxcName"),
  }),
};

/**
 * Validates one step's payload. Drafts may be incomplete, so only field types, lengths, and
 * options are checked; completeness is {@link missingRequiredFields}'s job at submit time.
 */
export function parseStep<S extends ApplicationStep>(
  step: S,
  input: unknown
): Parsed<StepValues[S]> {
  if (!isRecord(input)) return { ok: false, message: "Body must be a JSON object." };

  try {
    return { ok: true, value: PARSERS[step](input) };
  } catch (error) {
    if (error instanceof FieldError) return { ok: false, message: error.message };
    throw error;
  }
}

/**
 * Validates the agreements sent with a submit. Absent means not agreed; whether the required
 * ones were given is the service's call (see REQUIRED_AGREEMENTS).
 */
export function parseAgreements(input: unknown): Parsed<ApplicationAgreements> {
  if (!isRecord(input)) return { ok: false, message: "Body must be a JSON object." };

  try {
    return {
      ok: true,
      value: {
        mlhCodeOfConduct: optionalBoolean(input, "mlhCodeOfConduct"),
        mlhDataSharing: optionalBoolean(input, "mlhDataSharing"),
        mlhEmails: optionalBoolean(input, "mlhEmails"),
        cxcTerms: optionalBoolean(input, "cxcTerms"),
      },
    };
  } catch (error) {
    if (error instanceof FieldError) return { ok: false, message: error.message };
    throw error;
  }
}

/** Fields the design marks with `*`, keyed the way the client names them. */
export function missingRequiredFields(app: Application): string[] {
  const { profile, personal, questions } = app;
  const required: Record<string, unknown> = {
    "profile.firstName": profile.firstName,
    "profile.lastName": profile.lastName,
    // "Other" without saying what it is (see joinChoices) is not an answer yet.
    // A partial number saved as a draft is not an answer yet.
    "personal.phone": personal.phone && isValidPhone(personal.phone) ? personal.phone : null,
    "personal.country": personal.country,
    "personal.university": hasUnfinishedOther(personal.university) ? null : personal.university,
    "personal.program": personal.program,
    "personal.yearOfStudy": personal.yearOfStudy,
    "personal.age": personal.age,
    "personal.dietaryRestrictions": hasUnfinishedOther(personal.dietaryRestrictions)
      ? null
      : personal.dietaryRestrictions,
    "personal.tshirtSize": personal.tshirtSize,
    "personal.hackathonExperience": personal.hackathonExperience.length || null,
    "personal.hackathonsAttended": personal.hackathonsAttended,
    "personal.skills": personal.skills.length || null,
    "personal.discord": personal.discord,
    "personal.github": personal.github,
    "personal.resumeKey": personal.resumeKey,
    "questions.project": questions.project,
    "questions.aiHallucination": questions.aiHallucination,
    "questions.prompt": questions.prompt,
    "questions.cxcName": questions.cxcName,
  };

  return Object.entries(required)
    .filter(([, value]) => value === null)
    .map(([key]) => key);
}

/** A trimmed string, or `null` when absent or blank. */
function optionalText(input: Input, key: string, maxLength = MAX_SHORT_LENGTH): string | null {
  const value = input[key];
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") throw new FieldError(`${key} must be a string.`);

  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw new FieldError(`${key} must be at most ${maxLength} characters.`);
  }
  return trimmed.length > 0 ? trimmed : null;
}

/** A boolean; absent means `false`. */
function optionalBoolean(input: Input, key: string): boolean {
  const value = input[key];
  if (value === undefined || value === null) return false;
  if (typeof value !== "boolean") throw new FieldError(`${key} must be true or false.`);
  return value;
}

/** A phone number typed with {@link PHONE_CHARACTERS} only; may be partial in a draft. */
function optionalPhone(input: Input, key: string): string | null {
  const phone = optionalText(input, key);
  if (phone && !PHONE_CHARACTERS.test(phone)) {
    throw new FieldError(`${key} may only contain digits, spaces, and + ( ) . -`);
  }
  return phone;
}

/** One of `options`, or `null` when absent or blank. */
function optionalChoice(input: Input, key: string, options: readonly string[]): string | null {
  const value = optionalText(input, key);
  if (value && !options.includes(value)) throw new FieldError(`${key} is not a listed option.`);
  return value;
}

/** A whole number of years in AGE_MIN–AGE_MAX, or `null` when absent. */
function optionalAge(input: Input, key: string): number | null {
  const value = input[key];
  if (value === undefined || value === null) return null;
  if (typeof value !== "number" || !isValidAge(value)) {
    throw new FieldError(`${key} must be a whole number from ${AGE_MIN} to ${AGE_MAX}.`);
  }
  return value;
}

/** An answer within its question's character limit (see ANSWER_CHARACTER_LIMITS). */
function optionalAnswer(input: Input, key: keyof QuestionsStep): string | null {
  const answer = optionalText(input, key, MAX_ANSWER_CHARS);
  const limit = ANSWER_CHARACTER_LIMITS[key];
  if (answer && countCharacters(answer) > limit) {
    throw new FieldError(`${key} must be at most ${limit} characters.`);
  }
  return answer;
}

/** A de-duplicated list drawn from `options`; absent means an empty list. */
function optionalOptions(input: Input, key: string, options: readonly string[]): string[] {
  const value = input[key];
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || !value.every((item) => options.includes(item))) {
    throw new FieldError(`${key} must be a list of: ${options.join(", ")}.`);
  }
  return [...new Set(value as string[])];
}

function isRecord(value: unknown): value is Input {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
