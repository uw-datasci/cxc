import {
  HACKATHON_EXPERIENCE,
  SKILLS,
  type Application,
  type ApplicationListItem,
  type ApplicationStatus,
  type HackathonExperience,
  type ProfileStep,
  type Skill,
} from "@/types/application";
import type { PersonName } from "@/types/people";
import type { ReviewableApplication } from "@/types/review";

import type {
  ApplicationListRecord,
  ApplicationRecord,
  ReviewableRecord,
} from "./applications.types";

/**
 * Nests a flat record into the API shape. Fields are picked explicitly so extra columns
 * (e.g. `previousResumeKey`) never leak into a response.
 */
export function toApplication(record: ApplicationRecord): Application {
  return {
    id: record.id,
    status: toStatus(record.status),
    profile: {
      firstName: record.firstName,
      lastName: record.lastName,
      preferredName: record.preferredName,
    },
    personal: {
      phone: record.phone,
      country: record.country,
      university: record.university,
      program: record.program,
      yearOfStudy: record.yearOfStudy,
      age: record.age,
      ethnicity: record.ethnicity,
      dietaryRestrictions: record.dietaryRestrictions,
      gender: record.gender,
      tshirtSize: record.tshirtSize,
      hackathonExperience: record.hackathonExperience.filter(isHackathonExperience),
      hackathonsAttended: record.hackathonsAttended,
      skills: record.skills.filter(isSkill),
      discord: record.discord,
      github: record.github,
      linkedin: record.linkedin,
      xHandle: record.xHandle,
      resumeSponsorConsent: record.resumeSponsorConsent,
      resumeKey: record.resumeKey,
    },
    questions: {
      project: record.project,
      aiHallucination: record.aiHallucination,
      prompt: record.prompt,
      cxcName: record.cxcName,
    },
    agreements: {
      mlhCodeOfConduct: record.mlhCodeOfConduct,
      mlhDataSharing: record.mlhDataSharing,
      mlhEmails: record.mlhEmails,
      cxcTerms: record.cxcTerms,
    },
    submittedAt: record.submittedAt ? new Date(record.submittedAt).toISOString() : null,
    updatedAt: new Date(record.updatedAt).toISOString(),
  };
}

/** Uses the account's name until the applicant has given one. */
export function toListItem(
  record: ApplicationListRecord,
  account: PersonName | undefined
): ApplicationListItem {
  return {
    id: record.id,
    name: fullName(record) || account?.name || null,
    email: account?.email ?? null,
    status: toStatus(record.status),
    university: record.university,
    program: record.program,
    submittedAt: record.submittedAt ? new Date(record.submittedAt).toISOString() : null,
    updatedAt: new Date(record.updatedAt).toISOString(),
  };
}

/** First and last name, or `""` when neither is filled in. */
export function fullName({
  firstName,
  lastName,
}: Pick<ProfileStep, "firstName" | "lastName">): string {
  return [firstName, lastName].filter(Boolean).join(" ");
}

/** The blinded shape for reviewers. Leaves out the owner and the resume's storage key. */
export function toReviewable(record: ReviewableRecord): ReviewableApplication {
  return {
    id: record.id,
    program: record.program,
    yearOfStudy: record.yearOfStudy,
    skills: record.skills.filter(isSkill),
    hackathonExperience: record.hackathonExperience.filter(isHackathonExperience),
    hackathonsAttended: record.hackathonsAttended,
    github: record.github,
    linkedin: record.linkedin,
    hasResume: Boolean(record.resumeKey?.trim()),
    answers: {
      project: record.project,
      aiHallucination: record.aiHallucination,
      prompt: record.prompt,
      cxcName: record.cxcName,
    },
  };
}

function toStatus(status: string): ApplicationStatus {
  return status === "submitted" ? "submitted" : "draft";
}

function isSkill(value: string): value is Skill {
  return (SKILLS as readonly string[]).includes(value);
}

function isHackathonExperience(value: string): value is HackathonExperience {
  return (HACKATHON_EXPERIENCE as readonly string[]).includes(value);
}
