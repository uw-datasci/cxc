import { clientConfig } from "@/config/client";
import { formatLongDate } from "@/lib/utils/date";
import type {
  ApplicationFilter,
  ApplicationStatus,
  HackathonExperience,
  QuestionsStep,
  Skill,
} from "@/types/application";

/**
 * Routes of the application portal, in flow order. `welcome` is the public entry screen
 * (every "Apply" link points there), then `/sign-up` (auth group). `continue` is where every
 * "take me to my application" link points (sign-in, email verification): with a draft in
 * progress it shows "Pick up where you left off", otherwise it redirects (Step 1 or submitted).
 */
export const APPLICATION_ROUTES = {
  welcome: "/apply/welcome",
  continue: "/apply/continue",
  personal: "/apply/personal",
  questions: "/apply/questions",
  review: "/apply/review",
  submitted: "/apply/submitted",
} as const;

/**
 * Where "Go to dashboard" leads after submitting. There is no applicant dashboard route
 * yet, so this is the site root until one exists.
 */
export const DASHBOARD_PATH = "/";

/** `?from=review` on a step page sends "Continue" back to the review step. */
export const FROM_REVIEW_PARAM = "from";
export const FROM_REVIEW_VALUE = "review";

/** Server-side cap on short text fields (`MAX_SHORT_LENGTH` in applications.validation). */
export const MAX_SHORT_LENGTH = 200;
/** Server-side cap on an answer's characters (`MAX_ANSWER_CHARS` in applications.validation). */
export const MAX_ANSWER_CHARS = 4000;

/** Schools shown first, before the applicant types; the full MLH list is `schools.json`. */
export const FEATURED_UNIVERSITIES = [
  "University of Waterloo",
  "Wilfrid Laurier University",
  "University of Toronto",
  "Toronto Metropolitan University",
  "York University",
  "McMaster University",
  "Western University",
  "Queen's University",
  "University of Ottawa",
  "Carleton University",
  "University of Guelph",
  "McGill University",
  "Concordia University",
  "University of British Columbia",
  "Simon Fraser University",
  "University of Alberta",
  "University of Calgary",
] as const;

export const YEAR_OPTIONS = [
  "Less than Secondary / High School",
  "Secondary / High School",
  "Undergraduate University (2 year - community college or similar)",
  "Undergraduate University (3+ year)",
  "Graduate University (Masters, Professional, Doctoral, etc)",
  "Code School / Bootcamp",
  "Other Vocational / Trade Program or Apprenticeship",
  "Post Doctorate",
  "Other",
  "I’m not currently a student",
  "Prefer not to answer",
] as const;

export const ETHNICITY_OPTIONS = [
  "Black or African",
  "East Asian",
  "South Asian",
  "Southeast Asian",
  "Middle Eastern or North African",
  "Hispanic or Latin American",
  "Indigenous",
  "White",
  "Multiple ethnicities",
  "Other",
  "Prefer not to say",
] as const;

export const DIETARY_OPTIONS = [
  "None",
  "Vegetarian",
  "Vegan",
  "Halal",
  "Kosher",
  "Gluten-free",
  "Lactose intolerant",
  "Nut allergy",
  "Other",
] as const;

export const GENDER_OPTIONS = [
  "Woman",
  "Man",
  "Non-binary",
  "Other",
  "Prefer not to say",
] as const;

export const TSHIRT_SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "XXL"] as const;

export const HACKATHONS_ATTENDED_OPTIONS = ["0", "1-2", "3-5", "6+"] as const;

export const HACKATHON_EXPERIENCE_LABELS: Record<HackathonExperience, string> = {
  none: "None",
  hacker: "Hacker",
  judge: "Judge",
  mentor: "Mentor",
  organizer: "Organizer",
};

export const SKILL_LABELS: Record<Skill, string> = {
  data_analysis: "Data analysis",
  data_visualization: "Data visualization",
  machine_learning: "Machine learning / AI",
  programming: "Programming",
  ui_ux_design: "UI/UX design",
  project_management: "Project management",
};

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  submitted: "Submitted",
  draft: "Draft",
};

export const APPLICATION_FILTER_LABELS: Record<ApplicationFilter, string> = {
  submitted: "Submitted",
  draft: "Drafts",
  all: "All",
};

/**
 * The four application questions of Step 2, in order. `multiline: false` answers in a
 * one-line field instead of a text box. Character limits: `ANSWER_CHARACTER_LIMITS`.
 */
export const APPLICATION_QUESTIONS: readonly {
  key: keyof QuestionsStep;
  prompt: string;
  multiline: boolean;
}[] = [
  {
    key: "project",
    prompt:
      "Tell us about your favourite project. What problem did it solve, what was the hardest part, and what would you change if you built it again?",
    multiline: true,
  },
  {
    key: "aiHallucination",
    prompt:
      "Describe a time an AI tool hallucinated a wrong answer. How did you catch it, and what did you do next?",
    multiline: true,
  },
  {
    key: "prompt",
    prompt:
      "Write the prompt you would use to answer the questions above to the best of “your” abilities. Include any context your “assistant” would need.",
    multiline: true,
  },
  {
    key: "cxcName",
    prompt: "What does CxC stand for (wrong answers only)?",
    multiline: false,
  },
];

/** Human names for the keys `POST /api/applications/submit` returns in `missing`. */
export const REQUIRED_FIELD_LABELS: Record<string, string> = {
  "profile.firstName": "First name",
  "profile.lastName": "Last name",
  "personal.phone": "Phone number",
  "personal.country": "Country of residence",
  "personal.university": "University",
  "personal.program": "Program",
  "personal.yearOfStudy": "Level of study",
  "personal.age": "Age",
  "personal.dietaryRestrictions": "Dietary restrictions",
  "personal.tshirtSize": "T-shirt size",
  "personal.hackathonExperience": "Prior hackathon experience",
  "personal.hackathonsAttended": "Hackathons attended",
  "personal.skills": "Your strongest skills",
  "personal.discord": "Discord",
  "personal.github": "GitHub",
  "personal.resumeKey": "Resume",
  "questions.project": "Question 1",
  "questions.aiHallucination": "Question 2",
  "questions.prompt": "Question 3",
  "questions.cxcName": "Question 4",
};

/** Shown on the application steps, and returned by the API, before `clientConfig.launchAt`. */
export const APPLICATIONS_NOT_OPEN_COPY = {
  title: "Applications not open yet",
  body: `Applications open ${formatLongDate(clientConfig.launchAt, "date")}. Your account is all set, so come back then to start your application.`,
  cta: "Back to home",
  apiMessage: `Applications open ${formatLongDate(clientConfig.launchAt)}.`,
} as const;

/** Shown on the application steps, and returned by the API, once applications have closed. */
export const APPLICATIONS_CLOSED_COPY = {
  title: "Applications are closed",
  body: "The deadline has passed, so applications can’t be started or submitted anymore. Thank you for your interest in CxC!",
  cta: "Back to home",
  apiMessage: "Applications are closed.",
} as const;

/** Shown to staff (volunteer and up) who wander into the application. */
export const STAFF_APPLY_COPY = {
  title: "Nice try!",
  body: "You're on the CxC crew, and staff applying is like the referee trying to score a goal. Your seat is on the other side of the table. It has better snacks anyway.",
  cta: "Back to the staff portal",
  apiMessage: "Staff can't apply to CxC. The referee doesn't get to score goals.",
} as const;
