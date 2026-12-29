import { cn } from "@/lib/utils";
import type { DeadlineNotice } from "@/types/application";

type DeadlineTextProps = {
  notice: DeadlineNotice;
  className?: string;
};

/**
 * The application deadline as a mono label over its date. Screen readers get `summary` instead,
 * since a crossed-out date isn't announced as one.
 */
export function DeadlineText({ notice, className }: Readonly<DeadlineTextProps>) {
  const { label, summary, tag, date, previousDate } = notice;

  return (
    <div className={cn("font-mono text-sm", className)}>
      <p className="sr-only">{summary}</p>
      <div aria-hidden className="flex flex-col gap-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 tracking-widest uppercase">
          {tag && <span className="bg-primary px-1.5 text-primary-foreground">{tag}</span>}
          {label}
        </p>
        {date && (
          <p className="flex flex-wrap gap-x-2 font-bold">
            {previousDate && (
              <s className="font-normal text-muted-foreground">{previousDate}</s>
            )}
            {date}
          </p>
        )}
      </div>
    </div>
  );
}
