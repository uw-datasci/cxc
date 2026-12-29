import type {
  Application,
  ApplicationAgreements,
  ApplicationStatus,
  PersonalStep,
  ProfileStep,
  QuestionsStep,
} from "@/types/application";
import type { UploadTicket } from "@/types/storage";
import type { Role } from "@/lib/auth/roles";

type StoredPersonal = Omit<PersonalStep, "hackathonExperience" | "skills"> & {
  hackathonExperience: string[];
  skills: string[];
};

export type ApplicationRecord = ProfileStep &
  StoredPersonal &
  QuestionsStep &
  ApplicationAgreements & {
    id: string;
    userId: string;
    status: string;
    submittedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  };

export type SaveStepResult =
  | { ok: true; application: Application }
  | { ok: false; reason: "invalid_input"; message: string }
  | { ok: false; reason: "already_submitted" }
  | { ok: false; reason: "not_open" }
  | { ok: false; reason: "closed" }
  | { ok: false; reason: "staff" };

export type SubmitResult =
  | { ok: true; application: Application }
  | { ok: false; reason: "not_started" | "already_submitted" | "not_open" | "closed" }
  | { ok: false; reason: "invalid_input"; message: string }
  | { ok: false; reason: "agreements_required" }
  | { ok: false; reason: "incomplete"; missing: string[] }
  | { ok: false; reason: "staff" };

export type { Parsed } from "@/server/shared/storage";

export type PersonalStepInput = Omit<PersonalStep, "resumeKey">;

export interface StepValues {
  profile: ProfileStep;
  personal: PersonalStepInput;
  questions: QuestionsStep;
}

export type CreateResumeUploadResult =
  | { ok: true; upload: UploadTicket }
  | { ok: false; reason: "invalid_input"; message: string }
  | { ok: false; reason: "already_submitted" }
  | { ok: false; reason: "not_open" }
  | { ok: false; reason: "closed" }
  | { ok: false; reason: "staff" };

export type AttachResumeResult =
  | { ok: true; application: Application }
  | { ok: false; reason: "invalid_input" | "invalid_file"; message: string }
  | { ok: false; reason: "already_submitted" }
  | { ok: false; reason: "not_open" }
  | { ok: false; reason: "closed" }
  | { ok: false; reason: "staff" };

export type ResumeUpdateRecord = ApplicationRecord & { previousResumeKey: string | null };

export type ReviewableRecord = QuestionsStep & {
  id: string;
  userId: string;
  program: string | null;
  yearOfStudy: string | null;
  skills: string[];
  hackathonExperience: string[];
  hackathonsAttended: string | null;
  github: string | null;
  linkedin: string | null;
  resumeKey: string | null;
};

export type ApplicantNameRecord = Pick<ProfileStep, "firstName" | "lastName"> & {
  id: string;
  userId: string;
  university: string | null;
};

export type ApplicantName = Pick<ApplicantNameRecord, "userId" | "university"> & {
  name: string;
};

export type ApplicationListRecord = Pick<
  ApplicationRecord,
  | "id"
  | "userId"
  | "status"
  | "firstName"
  | "lastName"
  | "university"
  | "program"
  | "submittedAt"
  | "updatedAt"
>;

export type ApplicationListQuery = {
  status: ApplicationStatus | null;
  search: string;
  limit: number;
  offset: number;
};

export type ApplicationListCounts = { submitted: number; draft: number; total: number };

export type Applicant = { userId: string; role: Role };
