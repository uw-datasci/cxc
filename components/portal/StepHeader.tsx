import { portalStepInfo, type PortalStepNumber } from "@/lib/constants/application-steps";
import { cn } from "@/lib/utils";

/**
 * "Step N: Name" eyebrow over the step's page title (Figma "Frame 237"). Step 0 (account
 * creation) shows its name alone, since it isn't one of the numbered application steps.
 */
export function StepHeader({
  step,
  className,
}: {
  step: PortalStepNumber;
  className?: string;
}) {
  const { name, title } = portalStepInfo(step);

  return (
    <StepHeading
      eyebrow={step === 0 ? name : `Step ${step}: ${name}`}
      title={title}
      className={className}
    />
  );
}

/** The markup of {@link StepHeader}, for portal screens that aren't a step (the resume screen). */
export function StepHeading({
  eyebrow,
  title,
  className,
}: {
  eyebrow: string;
  title: string;
  className?: string;
}) {
  return (
    <header className={cn("flex flex-col gap-1.25", className)}>
      <p className="font-mono text-sm text-muted-foreground lg:text-xl">{eyebrow}</p>
      <h1 className="font-bold">{title}</h1>
    </header>
  );
}
