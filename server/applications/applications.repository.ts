import "server-only";

import { BaseRepository, type Txn } from "@/server/shared/base.repository";
import type { ApplicationAgreements, ProfileStep, QuestionsStep } from "@/types/application";

import type {
  ApplicantNameRecord,
  ApplicationListCounts,
  ApplicationListQuery,
  ApplicationListRecord,
  ApplicationRecord,
  PersonalStepInput,
  ResumeUpdateRecord,
  ReviewableRecord,
} from "./applications.types";

/** Every `application` column, aliased to `ApplicationRecord`'s keys. Qualified for joins. */
const COLUMNS = (txn: Txn) => txn`
  application.id,
  application.user_id                 as "userId",
  application.status,
  application.first_name              as "firstName",
  application.last_name               as "lastName",
  application.preferred_name          as "preferredName",
  application.phone,
  application.country,
  application.university,
  application.program,
  application.year_of_study           as "yearOfStudy",
  application.age,
  application.ethnicity,
  application.dietary_restrictions    as "dietaryRestrictions",
  application.gender,
  application.tshirt_size             as "tshirtSize",
  application.hackathon_experience    as "hackathonExperience",
  application.hackathons_attended     as "hackathonsAttended",
  application.skills,
  application.discord,
  application.github,
  application.linkedin,
  application.x_handle                as "xHandle",
  application.resume_key              as "resumeKey",
  application.resume_sponsor_consent  as "resumeSponsorConsent",
  application.mlh_code_of_conduct     as "mlhCodeOfConduct",
  application.mlh_data_sharing        as "mlhDataSharing",
  application.mlh_emails              as "mlhEmails",
  application.cxc_terms               as "cxcTerms",
  application.answer_project         as "project",
  application.answer_ai_hallucination as "aiHallucination",
  application.answer_prompt           as "prompt",
  application.answer_cxc_name         as "cxcName",
  application.submitted_at            as "submittedAt",
  application.created_at              as "createdAt",
  application.updated_at              as "updatedAt"`;

/** Rows with this status (any when null) whose name, university or program contains `search`. */
const MATCHES = (txn: Txn, { status, search }: ApplicationListQuery) => txn`
  (${status}::text is null or status = ${status}::text)
  and position(
    lower(${search}::text)
    in lower(concat_ws(' ', first_name, last_name, preferred_name, university, program))
  ) > 0`;

/**
 * Data access for the applications domain. Internal to this folder — the app layer goes
 * through `applications.service.ts`. RLS scopes every query to the bound user and only
 * lets a row be updated while it is a draft.
 */
export class ApplicationsRepository extends BaseRepository {
  constructor(userId: string) {
    super(userId);
  }

  /** The bound user's application, or `null` if they have not started one. */
  async findMine(): Promise<ApplicationRecord | null> {
    return this.queryOne<ApplicationRecord>(
      (txn) => txn`select ${COLUMNS(txn)} from application where user_id = ${this.userId}::uuid`
    );
  }

  /**
   * Creates an empty draft if the user has none. A no-op when a row already exists, so
   * the step updates below always have a row to write to.
   */
  async ensureDraft(): Promise<void> {
    await this.query(
      (txn) => txn`
        insert into application (user_id)
        values (${this.userId}::uuid)
        on conflict (user_id) do nothing`
    );
  }

  /** Writes the profile step (names). Returns `null` when no draft row matched (e.g. already submitted). */
  async updateProfile(step: ProfileStep): Promise<ApplicationRecord | null> {
    return this.queryOne<ApplicationRecord>(
      (txn) => txn`
        update application set
          first_name     = ${step.firstName},
          last_name      = ${step.lastName},
          preferred_name = ${step.preferredName},
          updated_at     = now()
        where user_id = ${this.userId}::uuid and status = 'draft'
        returning ${COLUMNS(txn)}`
    );
  }

  /** Writes the personal step. Returns `null` when no draft row matched. */
  async updatePersonal(step: PersonalStepInput): Promise<ApplicationRecord | null> {
    return this.queryOne<ApplicationRecord>(
      (txn) => txn`
        update application set
          phone                  = ${step.phone},
          country                = ${step.country},
          university             = ${step.university},
          program                = ${step.program},
          year_of_study          = ${step.yearOfStudy},
          age                    = ${step.age},
          ethnicity              = ${step.ethnicity},
          dietary_restrictions   = ${step.dietaryRestrictions},
          gender                 = ${step.gender},
          tshirt_size            = ${step.tshirtSize},
          hackathon_experience   = ${step.hackathonExperience}::text[],
          hackathons_attended    = ${step.hackathonsAttended},
          skills                 = ${step.skills}::text[],
          discord                = ${step.discord},
          github                 = ${step.github},
          linkedin               = ${step.linkedin},
          x_handle               = ${step.xHandle},
          resume_sponsor_consent = ${step.resumeSponsorConsent},
          updated_at             = now()
        where user_id = ${this.userId}::uuid and status = 'draft'
        returning ${COLUMNS(txn)}`
    );
  }

  /** Writes the questions step. Returns `null` when no draft row matched. */
  async updateQuestions(step: QuestionsStep): Promise<ApplicationRecord | null> {
    return this.queryOne<ApplicationRecord>(
      (txn) => txn`
        update application set
          answer_project          = ${step.project},
          answer_ai_hallucination = ${step.aiHallucination},
          answer_prompt           = ${step.prompt},
          answer_cxc_name         = ${step.cxcName},
          updated_at              = now()
        where user_id = ${this.userId}::uuid and status = 'draft'
        returning ${COLUMNS(txn)}`
    );
  }

  /**
   * Points the draft at a new resume object and returns the key it replaced. The row is
   * locked while the old key is read, so two concurrent uploads each see the key the
   * other one wrote and no object is left unreferenced. Returns `null` when no draft
   * row matched.
   */
  async updateResumeKey(key: string): Promise<ResumeUpdateRecord | null> {
    return this.queryOne<ResumeUpdateRecord>(
      (txn) => txn`
        with previous as (
          select resume_key
          from application
          where user_id = ${this.userId}::uuid and status = 'draft'
          for update
        )
        update application set
          resume_key = ${key},
          updated_at = now()
        from previous
        where user_id = ${this.userId}::uuid and status = 'draft'
        returning ${COLUMNS(txn)}, previous.resume_key as "previousResumeKey"`
    );
  }

  /** Marks the draft submitted. Returns `null` when no draft row matched. */
  async markSubmitted(agreements: ApplicationAgreements): Promise<ApplicationRecord | null> {
    return this.queryOne<ApplicationRecord>(
      (txn) => txn`
        update application set
          status              = 'submitted',
          mlh_code_of_conduct = ${agreements.mlhCodeOfConduct},
          mlh_data_sharing    = ${agreements.mlhDataSharing},
          mlh_emails          = ${agreements.mlhEmails},
          cxc_terms           = ${agreements.cxcTerms},
          submitted_at        = now(),
          updated_at          = now()
        where user_id = ${this.userId}::uuid and status = 'draft'
        returning ${COLUMNS(txn)}`
    );
  }

  /** Reviewer: the unblinded columns of applications the bound user may review. */
  async findForReview(ids: string[]): Promise<ReviewableRecord[]> {
    return this.query<ReviewableRecord>(
      (txn) => txn`
        select
          id,
          user_id                 as "userId",
          program,
          year_of_study           as "yearOfStudy",
          skills,
          hackathon_experience    as "hackathonExperience",
          hackathons_attended     as "hackathonsAttended",
          github,
          linkedin,
          resume_key              as "resumeKey",
          answer_project          as "project",
          answer_ai_hallucination as "aiHallucination",
          answer_prompt           as "prompt",
          answer_cxc_name         as "cxcName"
        from review_applications(${ids}::uuid[])`
    );
  }

  /** Organizer: who sent each application. RLS hides them from everyone but their owner. */
  async findApplicantNames(ids: string[]): Promise<ApplicantNameRecord[]> {
    return this.query<ApplicantNameRecord>(
      (txn) => txn`
        select
          id,
          user_id    as "userId",
          first_name as "firstName",
          last_name  as "lastName",
          university
        from application
        where id = any (${ids}::uuid[])`
    );
  }

  /** Organizer: applications of any status, newest first, with how many there are. */
  async findPage(
    query: ApplicationListQuery
  ): Promise<{ rows: ApplicationListRecord[]; counts: ApplicationListCounts }> {
    const [rows, counts] = await this.transaction((txn) => [
      txn`
        select
          id,
          user_id      as "userId",
          status,
          first_name   as "firstName",
          last_name    as "lastName",
          university,
          program,
          submitted_at as "submittedAt",
          updated_at   as "updatedAt"
        from application
        where ${MATCHES(txn, query)}
        order by coalesce(submitted_at, updated_at) desc, id
        limit ${query.limit}::int offset ${query.offset}::int`,
      txn`
        select
          count(*) filter (where status = 'submitted')::int as "submitted",
          count(*) filter (where status = 'draft')::int     as "draft",
          count(*) filter (where ${MATCHES(txn, query)})::int as "total"
        from application`,
    ]);
    return {
      rows: rows as unknown as ApplicationListRecord[],
      counts: counts[0] as unknown as ApplicationListCounts,
    };
  }

  /** Organizer: one application, whoever sent it. RLS hides other people's rows. */
  async findById(id: string): Promise<ApplicationRecord | null> {
    return this.queryOne<ApplicationRecord>(
      (txn) => txn`select ${COLUMNS(txn)} from application where id = ${id}::uuid`
    );
  }

  /** Organizer: a submitted application's written answers. RLS hides other people's rows. */
  async findAnswers(id: string): Promise<QuestionsStep | null> {
    return this.queryOne<QuestionsStep>(
      (txn) => txn`
        select
          answer_project          as "project",
          answer_ai_hallucination as "aiHallucination",
          answer_prompt           as "prompt",
          answer_cxc_name         as "cxcName"
        from application
        where id = ${id}::uuid and status = 'submitted'`
    );
  }
}
