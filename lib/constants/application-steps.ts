/** One step of the application portal, as shown in the step header and progress bar. */
export interface ApplicationStepInfo {
  number: number;
  name: string;
  title: string;
}

/** The three numbered application steps, in order (Figma: CxC W27 "Application Web Dev"). */
export const APPLICATION_STEPS_INFO = [
  { number: 1, name: "Personal details", title: "About you" },
  { number: 2, name: "Application questions", title: "Your story" },
  { number: 3, name: "Review & submit", title: "Review application" },
] as const satisfies readonly ApplicationStepInfo[];

export type ApplicationStepNumber = (typeof APPLICATION_STEPS_INFO)[number]["number"];

/**
 * Step 0: account creation (`/sign-up`, `/verify-email`). It comes before the application,
 * so it has no diamond on the progress bar and no number in its header.
 */
export const ACCOUNT_STEP_INFO = {
  number: 0,
  name: "Create your account",
  title: "Let’s get started",
} as const satisfies ApplicationStepInfo;

export type PortalStepNumber = typeof ACCOUNT_STEP_INFO.number | ApplicationStepNumber;

/** Header copy for any portal step, Step 0 included. */
export function portalStepInfo(step: PortalStepNumber): ApplicationStepInfo {
  return step === ACCOUNT_STEP_INFO.number
    ? ACCOUNT_STEP_INFO
    : APPLICATION_STEPS_INFO[step - 1];
}

/** Header copy of the resume screen (`/apply/continue` with a draft in progress). */
export const RESUME_SCREEN_COPY = {
  eyebrow: "Welcome back",
  title: "Pick up where you left off",
} as const;
