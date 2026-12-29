import Link from "next/link";
import { WarningIcon } from "@phosphor-icons/react/dist/ssr";

import { DrawerRow } from "@/components/staff/RowDrawer";
import { REVIEW_ROUTES } from "@/lib/constants/review";
import { cn } from "@/lib/utils";
import type { RankedApplicant, ScoreMode } from "@/types/admissions";

import { ApplicantPanel } from "./ApplicantPanel";

const CELL = "px-3 py-3";
const NUMBER = `${CELL} text-right tabular-nums`;

type ApplicantTableProps<T extends RankedApplicant> = {
  label: string;
  applicants: T[];
  scoreMode: ScoreMode;
  linkConcerns: boolean;
  note?: (applicant: T) => string | null;
  action?: (applicant: T) => React.ReactNode;
};

/** Applicants by rank, inside a `RowDrawer`. The score they're ranked by is bold. */
export function ApplicantTable<T extends RankedApplicant>({
  label,
  applicants,
  scoreMode,
  linkConcerns,
  note,
  action,
}: ApplicantTableProps<T>) {
  const scoreClass = (mode: ScoreMode) => cn(NUMBER, mode === scoreMode && "font-bold");

  return (
    <div className="relative overflow-x-auto border border-border bg-card">
      <table aria-label={label} className="w-full text-left font-mono text-xs">
        <thead className="border-b border-border align-bottom">
          <tr>
            <Head className={NUMBER}>Rank</Head>
            <Head className={CELL}>Name</Head>
            <Head className={CELL}>University</Head>
            <Head className={scoreClass("adjusted")}>Adjusted</Head>
            <Head className={scoreClass("raw")}>Raw</Head>
            <Head className={NUMBER}>Reviews</Head>
            <Head className={NUMBER}>Champions</Head>
            {action ? (
              <Head className={CELL}>
                <span className="sr-only">Actions</span>
              </Head>
            ) : null}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {applicants.map((applicant) => {
            const text = note?.(applicant);
            return (
              <DrawerRow
                key={applicant.applicationId}
                id={applicant.applicationId}
                panel={<ApplicantPanel applicant={applicant} />}
              >
                <td className={NUMBER}>{applicant.rank}</td>
                <td className={cn(CELL, "min-w-40")}>
                  <button
                    type="button"
                    data-row-trigger
                    aria-haspopup="dialog"
                    className="cursor-pointer text-left font-sans text-sm font-bold underline-offset-4 focus-visible:underline"
                  >
                    {applicant.name}
                  </button>
                  {text ? <span className="block pt-1">{text}</span> : null}
                  {applicant.concernOpen ? <OpenConcern linked={linkConcerns} /> : null}
                </td>
                <td className={cn(CELL, "min-w-40")}>{applicant.university ?? "–"}</td>
                <td className={scoreClass("adjusted")}>{applicant.adjusted.toFixed(2)}</td>
                <td className={scoreClass("raw")}>{applicant.raw.toFixed(2)}</td>
                <td className={NUMBER}>{applicant.reviewCount}</td>
                <td className={NUMBER}>{applicant.champions || "–"}</td>
                {action ? (
                  <td className={cn(CELL, "text-right")}>{action(applicant)}</td>
                ) : null}
              </DrawerRow>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Links to the Concerns page for the people who can open it. */
function OpenConcern({ linked }: { linked: boolean }) {
  const className = "flex items-center gap-1 pt-1";
  const content = (
    <>
      <WarningIcon aria-hidden weight="fill" className="size-3.5 shrink-0" />
      Open Concern
    </>
  );
  if (!linked) return <span className={className}>{content}</span>;
  return (
    <Link
      href={REVIEW_ROUTES.concerns}
      className={cn(className, "underline underline-offset-4")}
    >
      {content}
    </Link>
  );
}

function Head({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <th scope="col" className={cn("font-normal", className)}>
      {children}
    </th>
  );
}
