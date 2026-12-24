import type {
  Application,
  PersonalStep,
  ProfileStep,
  QuestionsStep,
  ResumeUploadTicket,
} from "@/types/application";

/** Row shape of `application`. */
export interface ApplicationRow {
  id: string;
  user_id: string;
  status: string;
  first_name: string | null;
  last_name: string | null;
  preferred_name: string | null;
  phone: string | null;
  country: string | null;
  university: string | null;
  program: string | null;
  year_of_study: string | null;
  age: number | null;
  ethnicity: string | null;
  dietary_restrictions: string | null;
  gender: string | null;
  tshirt_size: string | null;
  hackathon_experience: string[];
  hackathons_attended: string | null;
  skills: string[];
  discord: string | null;
  github: string | null;
  linkedin: string | null;
  x_handle: string | null;
  resume_key: string | null;
  resume_sponsor_consent: boolean;
  mlh_code_of_conduct: boolean;
  mlh_data_sharing: boolean;
  mlh_emails: boolean;
  cxc_terms: boolean;
  answer_project: string | null;
  answer_ai_hallucination: string | null;
  answer_prompt: string | null;
  answer_cxc_name: string | null;
  submitted_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export type SaveStepResult =
  | { ok: true; application: Application }
  | { ok: false; reason: "invalid_input"; message: string }
  | { ok: false; reason: "already_submitted" }
  | { ok: false; reason: "not_open" };

export type SubmitResult =
  | { ok: true; application: Application }
  | { ok: false; reason: "not_started" | "already_submitted" | "not_open" }
  | { ok: false; reason: "invalid_input"; message: string }
  | { ok: false; reason: "agreements_required" }
  | { ok: false; reason: "incomplete"; missing: string[] };

export type { Parsed } from "@/server/shared/storage";

/** The personal step as saved through the step endpoint; `resumeKey` is owned by the resume upload. */
export type PersonalStepInput = Omit<PersonalStep, "resumeKey">;

/** The parsed payload for each saveable step. */
export interface StepValues {
  profile: ProfileStep;
  personal: PersonalStepInput;
  questions: QuestionsStep;
}

export type CreateResumeUploadResult =
  | { ok: true; upload: ResumeUploadTicket }
  | { ok: false; reason: "invalid_input"; message: string }
  | { ok: false; reason: "already_submitted" }
  | { ok: false; reason: "not_open" };

export type AttachResumeResult =
  | { ok: true; application: Application }
  | { ok: false; reason: "invalid_input" | "invalid_file"; message: string }
  | { ok: false; reason: "already_submitted" }
  | { ok: false; reason: "not_open" };

/** `application` after a resume update, with the key it replaced. */
export interface ResumeUpdateRow extends ApplicationRow {
  previous_resume_key: string | null;
}
