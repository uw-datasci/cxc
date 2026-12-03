import {
  HACKATHON_EXPERIENCE,
  MAX_ANSWER_WORDS,
  RESUME_CONTENT_TYPE,
  RESUME_MAX_BYTES,
  SKILLS,
  type Application,
  type ApplicationStep,
  type HackathonExperience,
  type Skill,
} from "@/types/application";

import type { Parsed, StepValues } from "./applications.types";

/** Short single-line fields (names, dropdown values, handles). */
const MAX_SHORT_LENGTH = 200;
/** Hard cap on a free-text answer, so a word count can't hide a huge payload. */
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
      university: optionalText(input, "university"),
      program: optionalText(input, "program"),
      yearOfStudy: optionalText(input, "yearOfStudy"),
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
    };
  },

  questions: (input) => ({
    goals: optionalAnswer(input, "goals"),
    project: optionalAnswer(input, "project"),
    challenge: optionalAnswer(input, "challenge"),
    funFact: optionalAnswer(input, "funFact"),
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

/** Folder for resume objects; each user's resumes live under `resumes/{userId}/`. */
const RESUME_KEY_PREFIX = "resumes";
const RESUME_FILENAME = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/;

/** A fresh, unguessable object key for one of `userId`'s resumes. */
export function newResumeKey(userId: string): string {
  return `${RESUME_KEY_PREFIX}/${userId}/${crypto.randomUUID()}.pdf`;
}

/**
 * Whether `key` has the exact shape {@link newResumeKey} gives `userId`. This is what stops
 * a user from attaching, or getting the server to delete, anyone else's object.
 */
export function isOwnResumeKey(userId: string, key: string): boolean {
  const folder = `${RESUME_KEY_PREFIX}/${userId}/`;
  return key.startsWith(folder) && RESUME_FILENAME.test(key.slice(folder.length));
}

/** Validates a request to start a resume upload: a PDF within the size limit. */
export function parseResumeUploadRequest(input: unknown): Parsed<{ size: number }> {
  if (!isRecord(input)) return { ok: false, message: "Body must be a JSON object." };

  if (input.contentType !== RESUME_CONTENT_TYPE) {
    return { ok: false, message: "Your resume must be a PDF." };
  }
  const { size } = input;
  if (typeof size !== "number" || !Number.isInteger(size) || size <= 0) {
    return { ok: false, message: "size must be the file size in bytes." };
  }
  if (size > RESUME_MAX_BYTES) return { ok: false, message: resumeTooLargeMessage() };
  return { ok: true, value: { size } };
}

/** Validates the key sent back after an upload: it must be one issued to `userId`. */
export function parseResumeKey(userId: string, input: unknown): Parsed<string> {
  if (!isRecord(input) || typeof input.key !== "string" || !isOwnResumeKey(userId, input.key)) {
    return { ok: false, message: "key must be the key returned when the upload started." };
  }
  return { ok: true, value: input.key };
}

export function resumeTooLargeMessage(): string {
  return `Your resume must be ${RESUME_MAX_BYTES / (1024 * 1024)} MB or smaller.`;
}

/** Fields the design marks with `*`, keyed the way the client names them. */
export function missingRequiredFields(app: Application): string[] {
  const { profile, personal, questions } = app;
  const required: Record<string, unknown> = {
    "profile.firstName": profile.firstName,
    "profile.lastName": profile.lastName,
    "personal.university": personal.university,
    "personal.program": personal.program,
    "personal.yearOfStudy": personal.yearOfStudy,
    "personal.dietaryRestrictions": personal.dietaryRestrictions,
    "personal.tshirtSize": personal.tshirtSize,
    "personal.hackathonExperience": personal.hackathonExperience.length || null,
    "personal.hackathonsAttended": personal.hackathonsAttended,
    "personal.skills": personal.skills.length || null,
    "personal.discord": personal.discord,
    "personal.github": personal.github,
    "personal.resumeKey": personal.resumeKey,
    "questions.goals": questions.goals,
    "questions.project": questions.project,
    "questions.challenge": questions.challenge,
    "questions.funFact": questions.funFact,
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

function optionalAnswer(input: Input, key: string): string | null {
  const answer = optionalText(input, key, MAX_ANSWER_CHARS);
  if (answer && countWords(answer) > MAX_ANSWER_WORDS) {
    throw new FieldError(`${key} must be at most ${MAX_ANSWER_WORDS} words.`);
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

function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

function isRecord(value: unknown): value is Input {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
