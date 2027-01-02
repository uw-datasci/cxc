import { CaretLeftIcon, CaretRightIcon, CircleNotchIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type StepNavProps = {
  backHref?: string;
  continueHref?: string;
  formId?: string;
  continueLabel?: string;
  pendingLabel?: string;
  pending?: boolean;
  className?: string;
};

const CONTINUE_CLASS =
  "h-14 w-51.25 min-w-0 shrink justify-end gap-0 pr-3 text-right text-lg leading-tight whitespace-normal sm:w-auto sm:min-w-51.25 sm:whitespace-nowrap";

/**
 * Bottom bar with "Go back" and "Continue" (Figma "Frame 235"/"Frame 238"), 107px tall.
 * It is sticky, so it stays pinned to the bottom of the viewport on every step.
 */
export function StepNav({
  backHref,
  continueHref,
  formId,
  continueLabel = "Continue",
  pendingLabel,
  pending = false,
  className,
}: StepNavProps) {
  // With a pendingLabel, a pending Continue shows that label and a spinner in place of the
  // arrow. Without one (e.g. verify-email), pending only disables the button.
  const busy = pending && pendingLabel !== undefined;
  const continueContent = (
    <>
      {busy ? pendingLabel : continueLabel}
      <span aria-hidden className="flex size-7.5 items-center justify-center">
        {busy ? (
          <CircleNotchIcon className="size-6 animate-spin motion-reduce:animate-none" />
        ) : (
          <CaretRightIcon className="size-7.5" />
        )}
      </span>
    </>
  );

  return (
    <nav
      aria-label="Application steps"
      className={cn(
        "sticky bottom-0 z-10 shrink-0 border-t border-border bg-card px-6.25 pt-4 pb-8.5 lg:px-10.75",
        className
      )}
    >
      <div className="flex items-center justify-between gap-6 lg:max-w-[731px]">
        {backHref ? (
          <Button
            asChild
            variant="outline"
            className="h-14 justify-start gap-0 border-2 border-primary bg-card pl-0 text-lg text-primary shadow-none hover:border-dark-blue hover:bg-card hover:text-dark-blue max-[360px]:px-2 min-[360px]:w-31.25"
          >
            <Link href={backHref}>
              <CaretLeftIcon aria-hidden className="size-7.5" />
              <span className="max-[360px]:sr-only">Go back</span>
            </Link>
          </Button>
        ) : (
          <span aria-hidden />
        )}

        {continueHref ? (
          <Button asChild className={CONTINUE_CLASS}>
            <Link href={continueHref}>{continueContent}</Link>
          </Button>
        ) : (
          <Button
            type="submit"
            form={formId}
            disabled={pending}
            aria-busy={pending || undefined}
            className={CONTINUE_CLASS}
          >
            {continueContent}
          </Button>
        )}
      </div>
    </nav>
  );
}
