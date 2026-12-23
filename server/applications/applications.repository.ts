import "server-only";

import { BaseRepository } from "@/server/shared/base.repository";
import type { ApplicationAgreements, ProfileStep, QuestionsStep } from "@/types/application";

import type { ApplicationRow, PersonalStepInput, ResumeUpdateRow } from "./applications.types";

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
  async findMine(): Promise<ApplicationRow | null> {
    return this.queryOne<ApplicationRow>(
      (txn) => txn`select * from application where user_id = ${this.userId}::uuid`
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
  async updateProfile(step: ProfileStep): Promise<ApplicationRow | null> {
    return this.queryOne<ApplicationRow>(
      (txn) => txn`
        update application set
          first_name     = ${step.firstName},
          last_name      = ${step.lastName},
          preferred_name = ${step.preferredName},
          updated_at     = now()
        where user_id = ${this.userId}::uuid and status = 'draft'
        returning *`
    );
  }

  /** Writes the personal step. Returns `null` when no draft row matched. */
  async updatePersonal(step: PersonalStepInput): Promise<ApplicationRow | null> {
    return this.queryOne<ApplicationRow>(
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
        returning *`
    );
  }

  /** Writes the questions step. Returns `null` when no draft row matched. */
  async updateQuestions(step: QuestionsStep): Promise<ApplicationRow | null> {
    return this.queryOne<ApplicationRow>(
      (txn) => txn`
        update application set
          answer_project          = ${step.project},
          answer_ai_hallucination = ${step.aiHallucination},
          answer_prompt           = ${step.prompt},
          answer_cxc_name         = ${step.cxcName},
          updated_at              = now()
        where user_id = ${this.userId}::uuid and status = 'draft'
        returning *`
    );
  }

  /**
   * Points the draft at a new resume object and returns the key it replaced. The row is
   * locked while the old key is read, so two concurrent uploads each see the key the
   * other one wrote and no object is left unreferenced. Returns `null` when no draft
   * row matched.
   */
  async updateResumeKey(key: string): Promise<ResumeUpdateRow | null> {
    return this.queryOne<ResumeUpdateRow>(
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
        returning application.*, previous.resume_key as previous_resume_key`
    );
  }

  /** Marks the draft submitted. Returns `null` when no draft row matched. */
  async markSubmitted(agreements: ApplicationAgreements): Promise<ApplicationRow | null> {
    return this.queryOne<ApplicationRow>(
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
        returning *`
    );
  }
}
