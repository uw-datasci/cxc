import "server-only";

import { canApply } from "@/lib/auth/roles";
import { MAX_SHORT_LENGTH } from "@/lib/constants/application-form";
import { isUuid } from "@/lib/utils/validation";
import { peopleService } from "@/server/people/people.service";
import { ResumeService } from "@/server/resumes/resumes.service";
import {
  REQUIRED_AGREEMENTS,
  type Application,
  type ApplicationFilter,
  type ApplicationList,
  type ApplicationPhase,
  type ApplicationStep,
  type DeadlineNotice,
  type QuestionsStep,
} from "@/types/application";
import type { ReviewableApplication } from "@/types/review";

import { fullName, toApplication, toListItem, toReviewable } from "./applications.mapper";
import { ApplicationsRepository } from "./applications.repository";
import { applicationPhase, deadlineNotice } from "./applications.rules";
import type {
  Applicant,
  ApplicantName,
  ApplicationRecord,
  AttachResumeResult,
  CreateResumeUploadResult,
  SaveStepResult,
  StepValues,
  SubmitResult,
} from "./applications.types";
import { missingRequiredFields, parseAgreements, parseStep } from "./applications.validation";

const LIST_PAGE_SIZE = 100;

/** How each step's parsed payload is written; keeps `saveStep` free of per-step branches. */
const WRITERS: {
  [S in ApplicationStep]: (
    repository: ApplicationsRepository,
    value: StepValues[S]
  ) => Promise<ApplicationRecord | null>;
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
 *
 * Every write is refused with `not_open` until `clientConfig.launchAt`, and with `closed` once
 * the final deadline (`serverConfig.applicationsExtendedTo`) has passed.
 */
class ApplicationService {
  /** Where applications are between launch and closing. Call it per request. */
  getPhase(): ApplicationPhase {
    return applicationPhase();
  }

  /** The deadline to show applicants right now, or `null` before launch. */
  getDeadlineNotice(): DeadlineNotice | null {
    return deadlineNotice();
  }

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
    { userId, role }: Applicant,
    step: ApplicationStep,
    input: unknown
  ): Promise<SaveStepResult> {
    if (!canApply(role)) return { ok: false, reason: "staff" };
    const refusal = this.writeRefusal();
    if (refusal) return { ok: false, reason: refusal };
    const repository = new ApplicationsRepository(userId);

    const existing = await repository.findMine();
    if (existing?.status === "submitted") return { ok: false, reason: "already_submitted" };

    return this.write(repository, step, input, !existing);
  }

  /**
   * Submits the user's draft once every required field is filled in and the required
   * agreements (`input`, see REQUIRED_AGREEMENTS) are given; the agreements are saved with it.
   */
  async submit({ userId, role }: Applicant, input: unknown): Promise<SubmitResult> {
    if (!canApply(role)) return { ok: false, reason: "staff" };
    const refusal = this.writeRefusal();
    if (refusal) return { ok: false, reason: refusal };
    const agreements = parseAgreements(input);
    if (!agreements.ok) {
      return { ok: false, reason: "invalid_input", message: agreements.message };
    }
    if (REQUIRED_AGREEMENTS.some((key) => !agreements.value[key])) {
      return { ok: false, reason: "agreements_required" };
    }

    const repository = new ApplicationsRepository(userId);

    const existing = await repository.findMine();
    if (!existing) return { ok: false, reason: "not_started" };
    if (existing.status === "submitted") return { ok: false, reason: "already_submitted" };

    const missing = missingRequiredFields(toApplication(existing));
    if (missing.length > 0) return { ok: false, reason: "incomplete", missing };

    const row = await repository.markSubmitted(agreements.value);
    if (!row) return { ok: false, reason: "already_submitted" };
    return { ok: true, application: toApplication(row) };
  }

  /** Returns a presigned resume upload URL; {@link attachResume} confirms the upload. */
  async createResumeUpload(
    { userId, role }: Applicant,
    input: unknown
  ): Promise<CreateResumeUploadResult> {
    if (!canApply(role)) return { ok: false, reason: "staff" };
    const refusal = this.writeRefusal();
    if (refusal) return { ok: false, reason: refusal };
    const existing = await new ApplicationsRepository(userId).findMine();
    if (existing?.status === "submitted") return { ok: false, reason: "already_submitted" };

    const result = await new ResumeService(userId).createUpload(input);
    if (!result.ok) return { ok: false, reason: "invalid_input", message: result.message };
    return { ok: true, upload: result.upload };
  }

  /**
   * Verifies an uploaded resume, attaches it to the draft, and deletes the one it replaces.
   * Rejected uploads are deleted.
   */
  async attachResume({ userId, role }: Applicant, input: unknown): Promise<AttachResumeResult> {
    if (!canApply(role)) return { ok: false, reason: "staff" };
    const refusal = this.writeRefusal();
    if (refusal) return { ok: false, reason: refusal };
    const resumes = new ResumeService(userId);
    const parsed = resumes.parseKey(input);
    if (!parsed.ok) return { ok: false, reason: "invalid_input", message: parsed.message };
    const key = parsed.value;

    const repository = new ApplicationsRepository(userId);
    const existing = await repository.findMine();

    // Already attached (a retried request).
    if (existing?.resumeKey === key) return { ok: true, application: toApplication(existing) };

    if (existing?.status === "submitted") {
      await resumes.remove(key);
      return { ok: false, reason: "already_submitted" };
    }

    const problem = await resumes.verify(key);
    if (problem) {
      await resumes.remove(key);
      return { ok: false, reason: "invalid_file", message: problem };
    }

    if (!existing) await repository.ensureDraft();
    const row = await repository.updateResumeKey(key);
    if (!row) {
      // Submitted in the meantime.
      await resumes.remove(key);
      return { ok: false, reason: "already_submitted" };
    }

    const previous = row.previousResumeKey;
    if (previous && previous !== key) await resumes.remove(previous);
    return { ok: true, application: toApplication(row) };
  }

  /**
   * Reviewer: applications without the applicant's identity, keyed by id. Ones the caller
   * neither holds nor has reviewed are left out.
   */
  async getForReview(
    userId: string,
    ids: string[]
  ): Promise<Map<string, ReviewableApplication>> {
    if (ids.length === 0) return new Map();
    const rows = await new ApplicationsRepository(userId).findForReview(ids);
    return new Map(rows.map((row) => [row.id, toReviewable(row)]));
  }

  /** Reviewer: a short-lived link to the resume, or `null` if there isn't one to open. */
  async getReviewResumeUrl(userId: string, id: string): Promise<string | null> {
    const [row] = await new ApplicationsRepository(userId).findForReview([id]);
    if (!row?.resumeKey) return null;
    return new ResumeService(row.userId).getReadUrl(row.resumeKey);
  }

  /** Organizer: who sent each application, keyed by application id. */
  async getApplicantNames(userId: string, ids: string[]): Promise<Map<string, ApplicantName>> {
    if (ids.length === 0) return new Map();
    const rows = await new ApplicationsRepository(userId).findApplicantNames(ids);
    return new Map(
      rows.map(({ id, firstName, lastName, ...row }) => [
        id,
        { ...row, name: fullName({ firstName, lastName }) },
      ])
    );
  }

  /**
   * Everyone's applications, newest first, a page at a time. Superadmins only, which the page
   * enforces: the database also lets organizers read these rows, for admissions.
   */
  async listAll(
    userId: string,
    { filter, search, page }: { filter: ApplicationFilter; search: string; page: number }
  ): Promise<ApplicationList> {
    const { rows, counts } = await new ApplicationsRepository(userId).findPage({
      status: filter === "all" ? null : filter,
      search: search.slice(0, MAX_SHORT_LENGTH),
      limit: LIST_PAGE_SIZE,
      offset: (page - 1) * LIST_PAGE_SIZE,
    });
    const accounts = await peopleService.namesFor(
      userId,
      rows.map((row) => row.userId)
    );
    return {
      applications: rows.map((row) => toListItem(row, accounts.get(row.userId))),
      counts: {
        submitted: counts.submitted,
        draft: counts.draft,
        all: counts.submitted + counts.draft,
      },
      total: counts.total,
      page,
      pages: Math.max(1, Math.ceil(counts.total / LIST_PAGE_SIZE)),
    };
  }

  /** One application in full, drafts included. Superadmins only, which the route enforces. */
  async getById(userId: string, id: string): Promise<Application | null> {
    if (!isUuid(id)) return null;
    const row = await new ApplicationsRepository(userId).findById(id);
    return row && toApplication(row);
  }

  /** A short-lived link to that application's resume, or `null` if there isn't one to open. */
  async getResumeUrl(userId: string, id: string): Promise<string | null> {
    if (!isUuid(id)) return null;
    const row = await new ApplicationsRepository(userId).findById(id);
    if (!row?.resumeKey) return null;
    return new ResumeService(row.userId).getReadUrl(row.resumeKey);
  }

  /** Organizer: a submitted application's written answers, whoever reviewed it. */
  async getAnswers(userId: string, id: string): Promise<QuestionsStep | null> {
    return new ApplicationsRepository(userId).findAnswers(id);
  }

  private writeRefusal(): "not_open" | "closed" | null {
    const phase = this.getPhase();
    return phase === "not_open" || phase === "closed" ? phase : null;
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

/** Shared instance for route handlers. */
export const applicationService = new ApplicationService();
