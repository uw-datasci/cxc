import type {
  ApplicantIdentity,
  ConcernOutcome,
  CriterionScores,
  ResumeEvidence,
  ReviewFlags,
  ReviewStats,
} from "@/types/review";

import { readApiError } from "./errors";

/** Error from the review API. `message` is safe to show; a 409 means the page is out of date. */
export class ReviewApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
  }
}

async function request<T>(path: string, method: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api/admin/review/${path}`, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.ok) return response.json() as Promise<T>;

  const { message } = await readApiError(response, `Request failed (${response.status})`);
  throw new ReviewApiError(message, response.status);
}

/**
 * Holds the next application for the caller. `null` when nothing is left for them; a 409
 * means they still have practice to finish.
 */
export async function claimNextApplication(): Promise<string | null> {
  const { applicationId } = await request<{ applicationId: string | null }>("next", "POST");
  return applicationId;
}

/** Saves scores before submitting; resolves to the resume section once it is unlocked. */
export async function saveReviewDraft(
  applicationId: string,
  scores: Partial<CriterionScores>
): Promise<ResumeEvidence | null> {
  const { resume } = await request<{ resume: ResumeEvidence | null }>(
    `${applicationId}/draft`,
    "PUT",
    { scores }
  );
  return resume;
}

export async function fetchResumeUrl(applicationId: string): Promise<string> {
  const { url } = await request<{ url: string }>(`${applicationId}/resume`, "GET");
  return url;
}

type ReviewInput = { scores: Partial<CriterionScores>; flags: ReviewFlags };

export async function submitPractice(
  practiceId: string,
  scores: Partial<CriterionScores>
): Promise<void> {
  await request(`practice/${practiceId}`, "POST", { scores });
}

export async function submitReview(applicationId: string, input: ReviewInput): Promise<void> {
  await request(`${applicationId}/submit`, "POST", input);
}

export async function updateReview(reviewId: string, input: ReviewInput): Promise<void> {
  await request(`reviews/${reviewId}`, "PUT", input);
}

export async function recuseFromApplication(applicationId: string): Promise<void> {
  await request(`${applicationId}/recuse`, "POST");
}

/** `seenAt` is the newest concern on screen, so one raised since then is never settled unseen. */
export async function resolveConcern(
  applicationId: string,
  input: { outcome: ConcernOutcome; note: string; seenAt: string }
): Promise<void> {
  await request(`concerns/${applicationId}`, "POST", input);
}

export function fetchApplicant(applicationId: string): Promise<ApplicantIdentity> {
  return request(`concerns/${applicationId}/applicant`, "GET");
}

export function fetchReviewStats(): Promise<ReviewStats> {
  return request("stats", "GET");
}
