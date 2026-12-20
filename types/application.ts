/** Checkbox options from the "Prior hackathon experience" field (Step 1). */
export const HACKATHON_EXPERIENCE = ["none", "hacker", "judge", "mentor", "organizer"] as const;
export type HackathonExperience = (typeof HACKATHON_EXPERIENCE)[number];

/** Checkbox options from the "Your strongest skills" field (Step 1). */
export const SKILLS = [
  "data_analysis",
  "data_visualization",
  "machine_learning",
  "programming",
  "ui_ux_design",
  "project_management",
] as const;
export type Skill = (typeof SKILLS)[number];

/**
 * Most characters each application question's answer may have, enforced on the client
 * (live counter, Continue blocked while over) and by the server.
 */
export const ANSWER_CHARACTER_LIMITS = {
  project: 800,
  aiHallucination: 600,
  prompt: 500,
  cxcName: 30,
} as const satisfies Record<keyof QuestionsStep, number>;

/**
 * Characters in an answer, counted the same way on the client and the server: after
 * trimming (as the server stores it), and by code point, so an emoji counts once.
 */
export function countCharacters(text: string): number {
  return [...text.trim()].length;
}

/** The dietary option that needs a free-text detail. */
export const DIETARY_OTHER = "Other";
const DIETARY_OTHER_PREFIX = `${DIETARY_OTHER}: `;

/**
 * Dietary restrictions are stored in one column: a listed option ("Vegan"), or
 * "Other: <detail>" when the applicant picked Other and said what it is. A bare "Other"
 * is an unfinished draft. Used by the form (both directions) and the submit check.
 */
export function joinDietary(choice: string, detail: string): string {
  if (choice !== DIETARY_OTHER) return choice;
  const trimmed = detail.trim();
  return trimmed ? `${DIETARY_OTHER_PREFIX}${trimmed}` : DIETARY_OTHER;
}

/** Inverse of {@link joinDietary}: the dropdown choice and the "Other" detail. */
export function splitDietary(stored: string | null): { choice: string; detail: string } {
  if (stored?.startsWith(DIETARY_OTHER_PREFIX)) {
    return { choice: DIETARY_OTHER, detail: stored.slice(DIETARY_OTHER_PREFIX.length) };
  }
  return { choice: stored ?? "", detail: "" };
}

/** Longest "Other" detail that still fits the column's short-text cap once prefixed. */
export function maxDietaryDetailLength(maxStoredLength: number): number {
  return maxStoredLength - DIETARY_OTHER_PREFIX.length;
}

/** Accepted ages: a sanity range, not an eligibility rule. Keep in sync with the DB CHECK. */
export const AGE_MIN = 1;
export const AGE_MAX = 120;

/** Whether `age` is a whole number of years in {@link AGE_MIN}–{@link AGE_MAX}. */
export function isValidAge(age: number): boolean {
  return Number.isInteger(age) && age >= AGE_MIN && age <= AGE_MAX;
}

export type ApplicationStatus = "draft" | "submitted";

export interface ProfileStep {
  firstName: string | null;
  lastName: string | null;
  preferredName: string | null;
}

export interface PersonalStep {
  university: string | null;
  program: string | null;
  yearOfStudy: string | null;
  age: number | null;
  ethnicity: string | null;
  dietaryRestrictions: string | null;
  gender: string | null;
  tshirtSize: string | null;
  hackathonExperience: HackathonExperience[];
  hackathonsAttended: string | null;
  skills: Skill[];
  discord: string | null;
  github: string | null;
  linkedin: string | null;
  xHandle: string | null;
  /**
   * Storage key of the uploaded resume PDF. Read-only here: it is set by the resume upload
   * (`PUT /api/applications/resume`), never by saving this step.
   */
  resumeKey: string | null;
}

/** Resumes are PDFs of at most this many bytes. */
export const RESUME_MAX_BYTES = 5 * 1024 * 1024;
export const RESUME_CONTENT_TYPE = "application/pdf";

/** A one-time permission to upload a resume straight to storage. */
export interface ResumeUploadTicket {
  /** Pass back to `PUT /api/applications/resume` once the upload finishes. */
  key: string;
  /** Presigned URL to `PUT` the file to, with `Content-Type: application/pdf`. */
  uploadUrl: string;
  expiresAt: string;
}

export interface QuestionsStep {
  project: string | null;
  aiHallucination: string | null;
  prompt: string | null;
  cxcName: string | null;
}

/** The steps a draft can be saved for, as used in `PUT /api/applications/steps/{step}`. */
export const APPLICATION_STEPS = ["profile", "personal", "questions"] as const;
export type ApplicationStep = (typeof APPLICATION_STEPS)[number];

export interface Application {
  id: string;
  status: ApplicationStatus;
  profile: ProfileStep;
  personal: PersonalStep;
  questions: QuestionsStep;
  submittedAt: string | null;
  updatedAt: string;
}
