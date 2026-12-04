import "server-only";

import {
  createPresignedPut,
  deleteObject,
  headObject,
  readObjectPrefix,
} from "@/server/shared/r2";
import {
  RESUME_CONTENT_TYPE,
  RESUME_MAX_BYTES,
  type Application,
  type ApplicationStep,
} from "@/types/application";

import { toApplication } from "./applications.mapper";
import { ApplicationsRepository } from "./applications.repository";
import type {
  ApplicationRow,
  AttachResumeResult,
  CreateResumeUploadResult,
  SaveStepResult,
  StepValues,
  SubmitResult,
} from "./applications.types";
import {
  isOwnResumeKey,
  missingRequiredFields,
  newResumeKey,
  parseResumeKey,
  parseResumeUploadRequest,
  parseStep,
  resumeTooLargeMessage,
} from "./applications.validation";

/** How long a presigned resume upload URL stays valid. */
const RESUME_UPLOAD_TTL_SECONDS = 5 * 60;
/** Every PDF starts with these bytes ("%PDF-"). */
const PDF_SIGNATURE = [0x25, 0x50, 0x44, 0x46, 0x2d];

/** How each step's parsed payload is written; keeps `saveStep` free of per-step branches. */
const WRITERS: {
  [S in ApplicationStep]: (
    repository: ApplicationsRepository,
    value: StepValues[S]
  ) => Promise<ApplicationRow | null>;
} = {
  profile: (repository, value) => repository.updateProfile(value),
  personal: (repository, value) => repository.updatePersonal(value),
  questions: (repository, value) => repository.updateQuestions(value),
};

/**
 * Business logic for hacker applications — the entry point the app layer uses.
 *
 * Stateless: the caller's identity is passed to each method (from `auth.userId`), and a
 * repository bound to that user is created per call. Use the shared
 * {@link applicationService} instance rather than constructing one per request.
 */
class ApplicationService {
  /** The user's application, or `null` if they have not started one. */
  async getMine(userId: string): Promise<Application | null> {
    const row = await new ApplicationsRepository(userId).findMine();
    return row && toApplication(row);
  }

  /**
   * Required fields still blank on `application`, keyed as in a refused submit's `missing`
   * (e.g. `"personal.university"`). Lets the review step flag gaps before submitting.
   */
  missingFields(application: Application): string[] {
    return missingRequiredFields(application);
  }

  /** Saves one step of the user's draft, creating the draft on first save. */
  async saveStep(
    userId: string,
    step: ApplicationStep,
    input: unknown
  ): Promise<SaveStepResult> {
    const repository = new ApplicationsRepository(userId);

    const existing = await repository.findMine();
    if (existing?.status === "submitted") return { ok: false, reason: "already_submitted" };

    return this.write(repository, step, input, !existing);
  }

  /** Submits the user's draft once every required field is filled in. */
  async submit(userId: string): Promise<SubmitResult> {
    const repository = new ApplicationsRepository(userId);

    const existing = await repository.findMine();
    if (!existing) return { ok: false, reason: "not_started" };
    if (existing.status === "submitted") return { ok: false, reason: "already_submitted" };

    const missing = missingRequiredFields(toApplication(existing));
    if (missing.length > 0) return { ok: false, reason: "incomplete", missing };

    const row = await repository.markSubmitted();
    if (!row) return { ok: false, reason: "already_submitted" };
    return { ok: true, application: toApplication(row) };
  }

  /**
   * Starts a resume upload: checks the declared file, then issues a short-lived URL the
   * browser uploads the PDF to directly. Nothing is stored on the application until
   * {@link attachResume} confirms the upload.
   */
  async createResumeUpload(userId: string, input: unknown): Promise<CreateResumeUploadResult> {
    const parsed = parseResumeUploadRequest(input);
    if (!parsed.ok) return { ok: false, reason: "invalid_input", message: parsed.message };

    const existing = await new ApplicationsRepository(userId).findMine();
    if (existing?.status === "submitted") return { ok: false, reason: "already_submitted" };

    const key = newResumeKey(userId);
    const uploadUrl = await createPresignedPut({
      key,
      contentType: RESUME_CONTENT_TYPE,
      contentLength: parsed.value.size,
      expiresInSeconds: RESUME_UPLOAD_TTL_SECONDS,
    });
    const expiresAt = new Date(Date.now() + RESUME_UPLOAD_TTL_SECONDS * 1000).toISOString();

    return { ok: true, upload: { key, uploadUrl, expiresAt } };
  }

  /**
   * Finishes a resume upload: verifies the stored object really is a PDF within the size
   * limit, points the draft at it, and deletes the resume it replaces. A rejected or
   * unusable upload is deleted so it doesn't linger in the bucket.
   */
  async attachResume(userId: string, input: unknown): Promise<AttachResumeResult> {
    const parsed = parseResumeKey(userId, input);
    if (!parsed.ok) return { ok: false, reason: "invalid_input", message: parsed.message };
    const key = parsed.value;

    const repository = new ApplicationsRepository(userId);
    const existing = await repository.findMine();

    // Retried confirmation of the resume already on file: nothing to do (and nothing to delete).
    if (existing?.resume_key === key) return { ok: true, application: toApplication(existing) };

    if (existing?.status === "submitted") {
      await discardObject(key);
      return { ok: false, reason: "already_submitted" };
    }

    const problem = await checkUploadedResume(key);
    if (problem) {
      await discardObject(key);
      return { ok: false, reason: "invalid_file", message: problem };
    }

    if (!existing) await repository.ensureDraft();
    const row = await repository.updateResumeKey(key);
    if (!row) {
      // A submit landed in between; the new object will never be referenced.
      await discardObject(key);
      return { ok: false, reason: "already_submitted" };
    }

    const previous = row.previous_resume_key;
    // Only delete objects this feature created for this user, never an arbitrary stored key.
    if (previous && previous !== key && isOwnResumeKey(userId, previous)) {
      await discardObject(previous);
    }
    return { ok: true, application: toApplication(row) };
  }

  private async write<S extends ApplicationStep>(
    repository: ApplicationsRepository,
    step: S,
    input: unknown,
    isFirstSave: boolean
  ): Promise<SaveStepResult> {
    const parsed = parseStep(step, input);
    if (!parsed.ok) return { ok: false, reason: "invalid_input", message: parsed.message };

    if (isFirstSave) await repository.ensureDraft();
    const row = await WRITERS[step](repository, parsed.value);

    // The only way an update matches nothing is a submit landing in between.
    if (!row) return { ok: false, reason: "already_submitted" };
    return { ok: true, application: toApplication(row) };
  }
}

/** Why an uploaded resume object is unusable, or `null` if it is a valid PDF. */
async function checkUploadedResume(key: string): Promise<string | null> {
  const head = await headObject(key);
  if (!head) return "We couldn't find your uploaded file. Please try uploading it again.";
  if (head.size > RESUME_MAX_BYTES) return resumeTooLargeMessage();
  if (head.size === 0 || head.contentType !== RESUME_CONTENT_TYPE) {
    return "Your resume must be a PDF.";
  }

  const prefix = await readObjectPrefix(key, PDF_SIGNATURE.length);
  const isPdf = PDF_SIGNATURE.every((byte, index) => prefix[index] === byte);
  return isPdf ? null : "Your resume must be a PDF.";
}

/**
 * Best-effort delete. Called after the application is already consistent, so a storage
 * failure only leaves an unreferenced object behind; it is logged, not surfaced.
 */
async function discardObject(key: string): Promise<void> {
  try {
    await deleteObject(key);
  } catch (error) {
    console.error(`Failed to delete resume object "${key}":`, error);
  }
}

/** Shared instance for route handlers. */
export const applicationService = new ApplicationService();
