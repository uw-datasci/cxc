import type {
  Application,
  PersonalStep,
  ProfileStep,
  QuestionsStep,
} from "@/types/application";

/** Row shape of `application`. */
export interface ApplicationRow {
  id: string;
  user_id: string;
  status: string;
  first_name: string | null;
  last_name: string | null;
  preferred_name: string | null;
  university: string | null;
  program: string | null;
  year_of_study: string | null;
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
  answer_goals: string | null;
  answer_project: string | null;
  answer_challenge: string | null;
  answer_fun_fact: string | null;
  submitted_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export type SaveStepResult =
  | { ok: true; application: Application }
  | { ok: false; reason: "invalid_input"; message: string }
  | { ok: false; reason: "already_submitted" };

export type SubmitResult =
  | { ok: true; application: Application }
  | { ok: false; reason: "not_started" | "already_submitted" }
  | { ok: false; reason: "incomplete"; missing: string[] };

/** Outcome of parsing untrusted input: the typed value, or a message for the client. */
export type Parsed<T> = { ok: true; value: T } | { ok: false; message: string };

/** The parsed payload for each saveable step. */
export interface StepValues {
  profile: ProfileStep;
  personal: PersonalStep;
  questions: QuestionsStep;
}
