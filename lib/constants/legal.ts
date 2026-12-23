/** MLH policies that CxC applicants agree to (MLH member event requirement). */
export const MLH_POLICY_LINKS = {
  codeOfConduct: "https://github.com/MLH/mlh-policies/blob/main/code-of-conduct.md",
  privacyPolicy: "https://mlh.com/privacy",
  contestTerms: "https://github.com/MLH/mlh-policies/blob/main/contest-terms.md",
  dev: "https://dev.to",
} as const;

/** CxC's own legal pages, in `app/(legal)`. */
export const LEGAL_ROUTES = {
  privacy: "/privacy",
  terms: "/terms",
} as const;

/** Where privacy and terms questions go; named on both legal pages. */
export const LEGAL_CONTACT_EMAIL = "contact@uwdatascience.ca";

/** Shown as "Last updated" on both legal pages; bump it when either changes. */
export const LEGAL_LAST_UPDATED = "December 23, 2026";
