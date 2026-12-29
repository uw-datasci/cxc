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

/** The option that asks the applicant to say what they mean (dietary restrictions, university). */
export const OTHER_OPTION = "Other";
const OTHER_PREFIX = `${OTHER_OPTION}: `;
const CHOICE_SEPARATOR = "; ";

/**
 * Stores one or more choices in a single text column: listed options joined by "; ", with
 * "Other: <detail>" last when Other is picked and explained. A bare "Other" is an unfinished
 * draft (see {@link hasUnfinishedOther}). Used by the form (both directions) and the submit check.
 */
export function joinChoices(choices: readonly string[], detail: string): string {
  const listed = choices.filter((choice) => choice !== OTHER_OPTION);
  if (choices.includes(OTHER_OPTION)) {
    const trimmed = detail.trim();
    listed.push(trimmed ? `${OTHER_PREFIX}${trimmed}` : OTHER_OPTION);
  }
  return listed.join(CHOICE_SEPARATOR);
}

/** Inverse of {@link joinChoices}: the picked options and the "Other" detail. */
export function splitChoices(stored: string | null): { choices: string[]; detail: string } {
  if (!stored) return { choices: [], detail: "" };
  const at = stored.indexOf(OTHER_PREFIX);
  const startsEntry = at === 0 || (at > 0 && stored.slice(at - 2, at) === CHOICE_SEPARATOR);
  if (!startsEntry) return { choices: stored.split(CHOICE_SEPARATOR), detail: "" };
  const head = at === 0 ? "" : stored.slice(0, at - CHOICE_SEPARATOR.length);
  return {
    choices: [...(head ? head.split(CHOICE_SEPARATOR) : []), OTHER_OPTION],
    detail: stored.slice(at + OTHER_PREFIX.length),
  };
}

/** Whether Other was picked without saying what it is. */
export function hasUnfinishedOther(stored: string | null): boolean {
  const { choices, detail } = splitChoices(stored);
  return choices.includes(OTHER_OPTION) && !detail.trim();
}

/** Longest "Other" detail that still fits the column's short-text cap next to `choices`. */
export function maxOtherDetailLength(
  maxStoredLength: number,
  choices: readonly string[]
): number {
  const listed = choices.filter((choice) => choice !== OTHER_OPTION);
  const used = listed.length
    ? listed.join(CHOICE_SEPARATOR).length + CHOICE_SEPARATOR.length
    : 0;
  return maxStoredLength - used - OTHER_PREFIX.length;
}

/** Accepted ages: a sanity range, not an eligibility rule. Keep in sync with the DB CHECK. */
export const AGE_MIN = 1;
export const AGE_MAX = 120;

/** Whether `age` is a whole number of years in {@link AGE_MIN}–{@link AGE_MAX}. */
export function isValidAge(age: number): boolean {
  return Number.isInteger(age) && age >= AGE_MIN && age <= AGE_MAX;
}

/** Characters a phone number may be typed with: digits, spaces, and + ( ) . - */
export const PHONE_CHARACTERS = /^[\d\s()+.-]*$/;
export const PHONE_MIN_DIGITS = 7;
export const PHONE_MAX_DIGITS = 15;

/**
 * Whether `phone` looks like a full phone number: only {@link PHONE_CHARACTERS}, with
 * {@link PHONE_MIN_DIGITS}–{@link PHONE_MAX_DIGITS} digits (E.164 allows at most 15).
 * Drafts may hold a partial number; this is checked on Continue and at submit.
 */
export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, "").length;
  return (
    PHONE_CHARACTERS.test(phone) && digits >= PHONE_MIN_DIGITS && digits <= PHONE_MAX_DIGITS
  );
}

export type ApplicationStatus = "draft" | "submitted";

export type ApplicationPhase = "not_open" | "open" | "extended" | "closed";

export type DeadlineNotice = {
  label: string;
  summary: string;
  tag?: string;
  date?: string;
  previousDate?: string;
  refreshAt?: string;
};

export const APPLICATION_FILTERS = ["submitted", "draft", "all"] as const;
export type ApplicationFilter = (typeof APPLICATION_FILTERS)[number];

export interface ApplicationListItem {
  id: string;
  name: string | null;
  email: string | null;
  status: ApplicationStatus;
  university: string | null;
  program: string | null;
  submittedAt: string | null;
  updatedAt: string;
}

export interface ApplicationList {
  applications: ApplicationListItem[];
  counts: Record<ApplicationFilter, number>;
  total: number;
  page: number;
  pages: number;
}

export interface ProfileStep {
  firstName: string | null;
  lastName: string | null;
  preferredName: string | null;
}

export interface PersonalStep {
  phone: string | null;
  country: string | null;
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
  resumeSponsorConsent: boolean;
  resumeKey: string | null;
}

/** Resumes are PDFs of at most this many bytes. */
export const RESUME_MAX_BYTES = 5 * 1024 * 1024;
export const RESUME_CONTENT_TYPE = "application/pdf";

export interface QuestionsStep {
  project: string | null;
  aiHallucination: string | null;
  prompt: string | null;
  cxcName: string | null;
}

/** The steps a draft can be saved for, as used in `PUT /api/applications/steps/{step}`. */
export const APPLICATION_STEPS = ["profile", "personal", "questions"] as const;
export type ApplicationStep = (typeof APPLICATION_STEPS)[number];

export interface ApplicationAgreements {
  mlhCodeOfConduct: boolean;
  mlhDataSharing: boolean;
  mlhEmails: boolean;
  cxcTerms: boolean;
}

/** Agreements that must be given to submit. Keep in sync with the DB submit rule. */
export const REQUIRED_AGREEMENTS = [
  "mlhCodeOfConduct",
  "mlhDataSharing",
  "cxcTerms",
] as const satisfies readonly (keyof ApplicationAgreements)[];

export interface Application {
  id: string;
  status: ApplicationStatus;
  profile: ProfileStep;
  personal: PersonalStep;
  questions: QuestionsStep;
  agreements: ApplicationAgreements;
  submittedAt: string | null;
  updatedAt: string;
}
