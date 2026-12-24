import {
  HACKATHON_EXPERIENCE,
  SKILLS,
  type Application,
  type HackathonExperience,
  type Skill,
} from "@/types/application";

import type { ApplicationRow } from "./applications.types";

/** Maps a database row to the shape the API returns. */
export function toApplication(row: ApplicationRow): Application {
  return {
    id: row.id,
    status: row.status === "submitted" ? "submitted" : "draft",
    profile: {
      firstName: row.first_name,
      lastName: row.last_name,
      preferredName: row.preferred_name,
    },
    personal: {
      phone: row.phone,
      country: row.country,
      university: row.university,
      program: row.program,
      yearOfStudy: row.year_of_study,
      age: row.age,
      ethnicity: row.ethnicity,
      dietaryRestrictions: row.dietary_restrictions,
      gender: row.gender,
      tshirtSize: row.tshirt_size,
      hackathonExperience: row.hackathon_experience.filter(
        (item): item is HackathonExperience =>
          (HACKATHON_EXPERIENCE as readonly string[]).includes(item)
      ),
      hackathonsAttended: row.hackathons_attended,
      skills: row.skills.filter((item): item is Skill =>
        (SKILLS as readonly string[]).includes(item)
      ),
      discord: row.discord,
      github: row.github,
      linkedin: row.linkedin,
      xHandle: row.x_handle,
      resumeSponsorConsent: row.resume_sponsor_consent,
      resumeKey: row.resume_key,
    },
    questions: {
      project: row.answer_project,
      aiHallucination: row.answer_ai_hallucination,
      prompt: row.answer_prompt,
      cxcName: row.answer_cxc_name,
    },
    agreements: {
      mlhCodeOfConduct: row.mlh_code_of_conduct,
      mlhDataSharing: row.mlh_data_sharing,
      mlhEmails: row.mlh_emails,
      cxcTerms: row.cxc_terms,
    },
    submittedAt: row.submitted_at ? new Date(row.submitted_at).toISOString() : null,
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}
