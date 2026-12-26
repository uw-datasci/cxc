import {
  DRAFT_ROUND_LABELS,
  draftRoundHeader,
  MAX_OVERRIDE_REASON,
  MAX_ROUND_SIZE,
  RANKING_CSV_HEADERS,
} from "@/lib/constants/admissions";
import type { CsvCell } from "@/lib/utils/csv";
import { toDateInput } from "@/lib/utils/date";
import {
  OVERRIDE_ACTIONS,
  SCORE_MODES,
  type DraftRoundPlace,
  type ExportedApplicant,
  type OverrideAction,
  type OverrideInput,
  type OverrideStatus,
  type RoundSettings,
} from "@/types/admissions";

type Parsed<T> = { ok: true; value: T } | { ok: false; message: string };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A round's settings. The RSVP date is a Toronto date, today or later, or `null` for now. */
export function parseRoundSettings(input: unknown, now = new Date()): Parsed<RoundSettings> {
  const { size, rsvpDate, scoreMode } = asRecord(input);

  if (
    typeof size !== "number" ||
    !Number.isInteger(size) ||
    size < 1 ||
    size > MAX_ROUND_SIZE
  ) {
    return {
      ok: false,
      message: `Enter how many offers to send, from 1 to ${MAX_ROUND_SIZE.toLocaleString("en-CA")}.`,
    };
  }
  const mode = SCORE_MODES.find((candidate) => candidate === scoreMode);
  if (!mode) return { ok: false, message: "Choose adjusted or raw scores." };

  if (rsvpDate !== null && !isCalendarDate(rsvpDate)) {
    return { ok: false, message: "Enter a valid RSVP date." };
  }
  if (rsvpDate !== null && rsvpDate < toDateInput(now)) {
    return { ok: false, message: "The RSVP date has passed. Pick a later one." };
  }
  return { ok: true, value: { size, rsvpDate, scoreMode: mode } };
}

export function parseOverride(input: unknown): Parsed<OverrideInput> {
  const { action, reason } = asRecord(input);
  const known = OVERRIDE_ACTIONS.find((candidate) => candidate === action);
  if (!known) return { ok: false, message: "Choose include or exclude." };

  const text = typeof reason === "string" ? reason.trim() : "";
  if (text.length === 0 || text.length > MAX_OVERRIDE_REASON) {
    return {
      ok: false,
      message: `Give a reason of up to ${MAX_OVERRIDE_REASON} characters.`,
    };
  }
  return { ok: true, value: { action: known, reason: text } };
}

type OverrideFacts = {
  action: OverrideAction;
  picked: boolean;
  concernOpen: boolean;
  disqualified: boolean;
  reviewCount: number;
  reviewsNeeded: number | null;
};

/** Whether an override does what it says, or why an include has no place. */
export function overrideStatus(facts: OverrideFacts): OverrideStatus {
  if (facts.action === "exclude" || facts.picked) return "applied";
  if (facts.disqualified) return "disqualified";
  if (facts.reviewsNeeded === null) return "not_in_queue";
  if (facts.concernOpen) return "concern_open";
  if (facts.reviewCount < facts.reviewsNeeded) return "needs_review";
  return "round_full";
}

/** Where someone stands in the draft round, or `null` when it doesn't touch them. */
export function draftRoundLabel({ override, picked }: DraftRoundPlace): string | null {
  if (picked && override === "include") return DRAFT_ROUND_LABELS.pickedIncluded;
  if (picked) return DRAFT_ROUND_LABELS.picked;
  if (override === "include") return DRAFT_ROUND_LABELS.includedNotPicked;
  if (override === "exclude") return DRAFT_ROUND_LABELS.excluded;
  return null;
}

/**
 * The ranking as spreadsheet rows, header first. The draft round column is there only when
 * a draft exists. Never add answers or resume links.
 */
export function rankingCsvRows(
  applicants: ExportedApplicant[],
  draftRoundNumber: number | null
): CsvCell[][] {
  const hasDraft = draftRoundNumber !== null;
  const header = [
    ...RANKING_CSV_HEADERS,
    ...(hasDraft ? [draftRoundHeader(draftRoundNumber)] : []),
  ];
  return [
    header,
    ...applicants.map((applicant) => [
      applicant.rank,
      applicant.name,
      applicant.email,
      applicant.university,
      roundScore(applicant.adjusted),
      roundScore(applicant.raw),
      applicant.reviewCount,
      applicant.champions,
      applicant.concernOpen ? "Yes" : null,
      ...(hasDraft ? [applicant.draftRound && draftRoundLabel(applicant.draftRound)] : []),
    ]),
  ];
}

// Numbers, not text, so spreadsheets sort them; 2 decimals like the page.
function roundScore(value: number): number {
  return Math.round(value * 100) / 100;
}

function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
}
