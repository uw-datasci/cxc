import { readApiError } from "./errors";

export interface JoinWaitlistResponse {
  success: true;
  message: string;
}

/** Submit an email address to the public waitlist endpoint. */
export async function joinWaitlist(email: string): Promise<JoinWaitlistResponse> {
  const response = await fetch("/api/waitlist", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });

  if (!response.ok) {
    const { message } = await readApiError(response, "Could not join the waiting list.");
    throw new Error(message);
  }

  return response.json() as Promise<JoinWaitlistResponse>;
}
