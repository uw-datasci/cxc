import { WarningIcon } from "@phosphor-icons/react/dist/ssr";

import { formatDifference, formatScore } from "@/lib/utils/score";
import { cn } from "@/lib/utils";
import type { PracticeComparison } from "@/types/review";

const CELL = "px-4 py-3";
const NUMBER = `${CELL} text-right whitespace-nowrap tabular-nums`;

/** The reviewer's own practice scores beside everyone else's average. */
export function PracticeComparisonTable({ rows }: { rows: PracticeComparison[] }) {
  return (
    <div className="overflow-x-auto border border-border bg-card">
      <table className="w-full text-left font-mono text-xs">
        <thead className="border-b border-border align-bottom">
          <tr>
            <th scope="col" className={cn(CELL, "font-normal")}>
              Practice application
            </th>
            <th scope="col" className={cn(NUMBER, "font-normal")}>
              You
            </th>
            <th scope="col" className={cn(NUMBER, "font-normal")}>
              Others
            </th>
            <th scope="col" className={cn(NUMBER, "font-normal")}>
              Difference
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map(({ practiceId, label, mine, othersAverage, difference, farApart }) => (
            <tr key={practiceId}>
              <th scope="row" className={cn(CELL, "font-sans text-sm font-bold")}>
                {label}
              </th>
              <td className={NUMBER}>{formatScore(mine)}</td>
              <td className={NUMBER}>{formatScore(othersAverage)}</td>
              <td className={cn(NUMBER, farApart && "bg-accent font-bold")}>
                {farApart ? (
                  <WarningIcon
                    weight="fill"
                    aria-label="Far apart"
                    className="mr-1 inline size-3.5"
                  />
                ) : null}
                {formatDifference(difference)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
