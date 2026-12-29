import {
  RESUME_CONTENT_TYPE,
  type Application,
  type ApplicationAgreements,
  type ApplicationStep,
} from "@/types/application";
import type { UploadTicket } from "@/types/storage";

import { readApiError } from "./errors";

/** Error from the applications API, with the fields still missing when submit is refused. */
export class ApplicationApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly missing: string[] = []
  ) {
    super(message);
  }
}

async function parse<T = Application>(response: Response): Promise<T> {
  if (response.ok) return response.json() as Promise<T>;

  const { message, missing } = await readApiError(
    response,
    `Request failed (${response.status})`
  );
  throw new ApplicationApiError(message, response.status, missing);
}

/** The signed-in user's application, or `null` if they have not started one. */
export async function fetchMyApplication(): Promise<Application | null> {
  const response = await fetch("/api/applications");
  if (response.status === 404) return null;
  return parse(response);
}

/** Superadmin: anyone's application. */
export async function fetchApplication(applicationId: string): Promise<Application> {
  return parse(await fetch(`/api/admin/applications/${applicationId}`));
}

/** Superadmin: a link to an applicant's resume that works for a minute. */
export async function fetchApplicationResumeUrl(applicationId: string): Promise<string> {
  const { url } = await parse<{ url: string }>(
    await fetch(`/api/admin/applications/${applicationId}/resume`)
  );
  return url;
}

/**
 * Saves one step of the draft. Send every field of the step; omitted fields are cleared.
 * Pass `keepalive` for a save that must outlive the page (e.g. on `pagehide`).
 */
export async function saveApplicationStep(
  step: ApplicationStep,
  fields: Record<string, unknown>,
  { keepalive = false }: { keepalive?: boolean } = {}
): Promise<Application> {
  return parse(
    await fetch(`/api/applications/steps/${step}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fields),
      keepalive,
    })
  );
}

/**
 * Submits the draft with the review step's agreements. Throws `ApplicationApiError` with
 * `missing` when it is incomplete.
 */
export async function submitApplication(
  agreements: ApplicationAgreements
): Promise<Application> {
  return parse(
    await fetch("/api/applications/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(agreements),
    })
  );
}

/**
 * Uploads a resume PDF and attaches it to the draft, replacing any earlier resume:
 *
 * 1. asks the API for a presigned upload URL,
 * 2. `PUT`s the file straight to storage (XHR, so `onProgress` gets real upload progress),
 * 3. confirms the upload, which the server verifies before attaching it.
 *
 * It always declares a PDF, because some systems report no MIME type for one; the server
 * checks the bytes regardless.
 *
 * Throws `ApplicationApiError` on any failure; its `message` is safe to show to the user.
 */
export async function uploadResume(
  file: File,
  { onProgress, signal }: { onProgress?: (fraction: number) => void; signal?: AbortSignal } = {}
): Promise<Application> {
  const ticket = await parse<UploadTicket>(
    await fetch("/api/applications/resume/upload-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contentType: RESUME_CONTENT_TYPE, size: file.size }),
      signal,
    })
  );

  await putFile(ticket.uploadUrl, file, onProgress, signal);

  return parse(
    await fetch("/api/applications/resume", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: ticket.key }),
      signal,
    })
  );
}

function putFile(
  url: string,
  file: File,
  onProgress?: (fraction: number) => void,
  signal?: AbortSignal
): Promise<void> {
  return new Promise((resolve, reject) => {
    const cancelled = () => reject(new DOMException("Upload cancelled", "AbortError"));
    if (signal?.aborted) return cancelled();

    const xhr = new XMLHttpRequest();
    const fail = () =>
      reject(new ApplicationApiError("We couldn't upload your resume. Please try again.", 0));

    xhr.open("PUT", url);
    // Must match the signed Content-Type exactly.
    xhr.setRequestHeader("Content-Type", RESUME_CONTENT_TYPE);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total);
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : fail());
    xhr.onerror = fail;
    xhr.onabort = cancelled;

    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(file);
  });
}
