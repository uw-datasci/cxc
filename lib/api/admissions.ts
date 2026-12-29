import type { ApplicationDetail, OverrideInput, RoundSettings } from "@/types/admissions";

import { readApiError } from "./errors";

/** Rejects with an `Error` whose message is safe to show. */
async function request<T>(path: string, method: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api/admin/admissions/${path}`, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.ok) return response.json() as Promise<T>;

  const { message } = await readApiError(response, `Request failed (${response.status})`);
  throw new Error(message);
}

export async function createRound(settings: RoundSettings): Promise<string> {
  const { id } = await request<{ id: string }>("rounds", "POST", settings);
  return id;
}

export async function updateRound(roundId: string, settings: RoundSettings): Promise<void> {
  await request(`rounds/${roundId}`, "PUT", settings);
}

export async function deleteRound(roundId: string): Promise<void> {
  await request(`rounds/${roundId}`, "DELETE");
}

export async function setOverride(
  roundId: string,
  applicationId: string,
  input: OverrideInput
): Promise<void> {
  await request(`rounds/${roundId}/overrides/${applicationId}`, "PUT", input);
}

export async function removeOverride(roundId: string, applicationId: string): Promise<void> {
  await request(`rounds/${roundId}/overrides/${applicationId}`, "DELETE");
}

export function fetchApplicationDetail(applicationId: string): Promise<ApplicationDetail> {
  return request(`applications/${applicationId}`, "GET");
}
