import { reviewRubric } from "@/config/review-rubric";
import { cn } from "@/lib/utils";
import { formatDifference, formatScore } from "@/lib/utils/score";
import type { PracticeProgress, PracticeResults as Results } from "@/types/review";

const CELL = "px-4 py-3";
const NUMBER = `${CELL} text-right whitespace-nowrap tabular-nums`;

type PracticeResultsProps = { results: Results; progress: PracticeProgress };

/** Everyone's practice round. Folded until the reader has done their own. */
export function PracticeResults({ results, progress }: PracticeResultsProps) {
  const { total, reviewers } = results;
  const finished = reviewers.filter(({ done }) => done === total).length;
  const readerDone = progress.done === progress.total;

  return (
    <section aria-labelledby="practice" className="flex flex-col gap-4">
      <h2 id="practice" className="text-header-small font-bold uppercase">
        Practice
      </h2>
      <p className="max-w-prose font-mono text-sm leading-relaxed">
        {finished} of {reviewers.length} people have scored all {total} practice applications.
        These scores never count toward a real one.
      </p>
      <details open={readerDone}>
        <summary className="cursor-pointer font-mono text-sm">
          {readerDone
            ? "Practice results"
            : "Show results. Finish your own practice first, so other people's scores don't sway yours."}
        </summary>
        <div className="flex flex-col gap-8 pt-5">
          <ReviewerPracticeTable results={results} />
          <ApplicationPracticeTable results={results} />
        </div>
      </details>
    </section>
  );
}

function ReviewerPracticeTable({ results: { total, reviewers } }: { results: Results }) {
  return (
    <Table
      caption="By reviewer"
      columns={["Reviewer", "Done", "Average", "Difference", "Gap to others"]}
      note="Difference is how much higher or lower they score than the others on the same applications. Gap ignores the direction."
    >
      {reviewers.map(({ reviewerId, name, done, average, difference, gap }) => (
        <tr key={reviewerId}>
          <RowHead>{name}</RowHead>
          <td className={NUMBER}>{done === 0 ? "Not started" : `${done} of ${total}`}</td>
          <td className={NUMBER}>{formatScore(average)}</td>
          <td className={NUMBER}>{formatDifference(difference)}</td>
          <td className={NUMBER}>{formatScore(gap)}</td>
        </tr>
      ))}
    </Table>
  );
}

function ApplicationPracticeTable({ results: { applications } }: { results: Results }) {
  return (
    <Table
      caption="By application"
      columns={["Application", "Scored by", "Average", "Lowest", "Highest", "Most disputed"]}
    >
      {applications.map((application) => (
        <tr key={application.practiceId}>
          <RowHead>{application.label}</RowHead>
          <td className={NUMBER}>{application.reviews}</td>
          <td className={NUMBER}>{formatScore(application.average)}</td>
          <td className={NUMBER}>{formatScore(application.lowest)}</td>
          <td className={NUMBER}>{formatScore(application.highest)}</td>
          <td className={NUMBER}>
            {reviewRubric.criteria.find(({ id }) => id === application.mostDisputed)?.label ??
              "–"}
          </td>
        </tr>
      ))}
    </Table>
  );
}

type TableProps = {
  caption: string;
  columns: string[];
  note?: string;
  children: React.ReactNode;
};

/** The first column is the row's name; the rest are right-aligned numbers. */
function Table({ caption, columns, note, children }: TableProps) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-header-tiny font-bold">{caption}</h3>
      <div className="overflow-x-auto border border-border bg-card">
        <table aria-label={caption} className="w-full text-left font-mono text-xs">
          <thead className="border-b border-border align-bottom">
            <tr>
              {columns.map((column, index) => (
                <th
                  key={column}
                  scope="col"
                  className={cn(index === 0 ? CELL : NUMBER, "font-normal")}
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">{children}</tbody>
        </table>
      </div>
      {note ? <p className="max-w-prose font-mono text-xs leading-relaxed">{note}</p> : null}
    </div>
  );
}

function RowHead({ children }: { children: React.ReactNode }) {
  return (
    <th scope="row" className={cn(CELL, "font-sans text-sm font-bold")}>
      {children}
    </th>
  );
}
