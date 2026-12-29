/** The scoring rules of a review. Pure: no database, no request. */

import { reviewRubric } from "@/config/review-rubric";
import { APPLICATION_QUESTIONS } from "@/lib/constants/application-form";
import { MAX_CHAMPION_NOTE, MAX_CONCERN_NOTE } from "@/lib/constants/review";
import type { QuestionsStep } from "@/types/application";
import {
  CONCERN_KINDS,
  CRITERION_IDS,
  SCORES,
  type ConcernKind,
  type CriterionId,
  type CriterionScores,
  type ReviewableApplication,
  type ReviewFlags,
  type ReviewRubric,
  type ReviewView,
  type Score,
} from "@/types/review";

type Parsed<T> = { ok: true; value: T } | { ok: false; message: string };

const rubric: ReviewRubric = reviewRubric;

function isQuestion(field: string): field is keyof QuestionsStep {
  return APPLICATION_QUESTIONS.some(({ key }) => key === field);
}

/** Criteria that read a written answer. The resume stays closed until these are scored. */
export const WRITTEN_CRITERIA: readonly CriterionId[] = rubric.criteria
  .filter(({ reads }) => reads.some(isQuestion))
  .map(({ id }) => id);

/** Criteria with nothing to read: every answer blank, or no resume. They score 1. */
export function automaticScores(application: ReviewableApplication): Partial<CriterionScores> {
  const scores: Partial<CriterionScores> = {};
  for (const { id, reads } of rubric.criteria) {
    const questions = reads.filter(isQuestion);
    const noAnswers =
      questions.length > 0 && questions.every((key) => !application.answers[key]?.trim());
    const noResume = reads.includes("resumeKey") && !application.hasResume;
    if (noAnswers || noResume) scores[id] = 1;
  }
  return scores;
}

/** Whether every written-answer criterion has a score. */
export function isResumeUnlocked(
  draft: Partial<CriterionScores>,
  automatic: Partial<CriterionScores>
): boolean {
  return WRITTEN_CRITERIA.every((id) => (automatic[id] ?? draft[id]) !== undefined);
}

/**
 * What the review screen gets. Fields are picked one by one, and `resume` (which usually
 * carries the applicant's name) is `null` until it is unlocked.
 */
export function toReviewView(
  application: ReviewableApplication,
  draft: Partial<CriterionScores>
): ReviewView {
  const automatic = automaticScores(application);
  return {
    applicationId: application.id,
    program: application.program,
    yearOfStudy: application.yearOfStudy,
    skills: application.skills,
    hackathonExperience: application.hackathonExperience,
    answers: application.answers,
    automaticScores: automatic,
    resume: isResumeUnlocked(draft, automatic)
      ? {
          hasResume: application.hasResume,
          github: application.github,
          linkedin: application.linkedin,
          hackathonsAttended: application.hackathonsAttended,
        }
      : null,
  };
}

/** Known criteria with a whole score from 1 to 5; anything else is refused. */
export function parsePartialScores(input: unknown): Parsed<Partial<CriterionScores>> {
  if (!isRecord(input)) return { ok: false, message: "scores must be an object." };

  const scores: Partial<CriterionScores> = {};
  for (const [id, score] of Object.entries(input)) {
    if (!isCriterion(id)) return { ok: false, message: `Unknown criterion: ${id}.` };
    if (!isScore(score)) return { ok: false, message: "Each score must be from 1 to 5." };
    scores[id] = score;
  }
  return { ok: true, value: scores };
}

/** A score for every criterion. Automatic scores replace whatever was sent. */
export function parseScores(
  input: unknown,
  automatic: Partial<CriterionScores>
): Parsed<CriterionScores> {
  const parsed = parsePartialScores(input);
  if (!parsed.ok) return parsed;

  const scores = { ...parsed.value, ...automatic };
  const missing = rubric.criteria.filter(({ id }) => scores[id] === undefined);
  if (missing.length > 0) {
    return {
      ok: false,
      message: `Score every criterion. Missing: ${missing.map(({ label }) => label).join(", ")}.`,
    };
  }
  return { ok: true, value: scores as CriterionScores };
}

/** Champion needs a reason; Concern needs a kind and a note. */
export function parseFlags(input: unknown): Parsed<ReviewFlags> {
  if (!isRecord(input)) return { ok: false, message: "flags must be an object." };
  const flags: ReviewFlags = { championNote: null, concern: null };

  if (rubric.flags.champion && input.championNote != null) {
    const note = parseNote(input.championNote, MAX_CHAMPION_NOTE);
    if (note === null) {
      return {
        ok: false,
        message: `Say why you'd champion them, in up to ${MAX_CHAMPION_NOTE} characters.`,
      };
    }
    flags.championNote = note;
  }

  if (rubric.flags.concern && input.concern != null) {
    const concern = isRecord(input.concern) ? input.concern : {};
    const note = parseNote(concern.note, MAX_CONCERN_NOTE);
    if (!isConcernKind(concern.kind) || note === null) {
      return {
        ok: false,
        message: `Pick a type of concern and describe it in up to ${MAX_CONCERN_NOTE} characters.`,
      };
    }
    flags.concern = { kind: concern.kind, note };
  }
  return { ok: true, value: flags };
}

/** A trimmed, non-empty note within `max` characters, or `null`. */
export function parseNote(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const note = value.trim();
  return note.length > 0 && note.length <= max ? note : null;
}

/** Stored scores, keeping only what the current rubric knows. */
export function readScores(stored: unknown): Partial<CriterionScores> {
  if (!isRecord(stored)) return {};
  return Object.fromEntries(
    Object.entries(stored).filter(([id, score]) => isCriterion(id) && isScore(score))
  );
}

function isCriterion(value: string): value is CriterionId {
  return (CRITERION_IDS as readonly string[]).includes(value);
}

function isScore(value: unknown): value is Score {
  return (SCORES as readonly unknown[]).includes(value);
}

function isConcernKind(value: unknown): value is ConcernKind {
  return (CONCERN_KINDS as readonly unknown[]).includes(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
