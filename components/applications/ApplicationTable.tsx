import { DrawerRow } from "@/components/staff/RowDrawer";
import { APPLICATION_STATUS_LABELS } from "@/lib/constants/application-form";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/utils/date";
import type { ApplicationListItem } from "@/types/application";

import { ApplicationPanel } from "./ApplicationPanel";

const CELL = "px-3 py-3";
const HEADINGS = ["Name", "Email", "University", "Program", "Status", "Submitted"];

/** Applications in rows that open in the `RowDrawer` around it. */
export function ApplicationTable({ applications }: { applications: ApplicationListItem[] }) {
  return (
    <div className="relative overflow-x-auto border border-border bg-card">
      <table aria-label="Applications" className="w-full text-left font-mono text-xs">
        <thead className="border-b border-border align-bottom">
          <tr>
            {HEADINGS.map((heading) => (
              <th key={heading} scope="col" className={cn(CELL, "font-normal")}>
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {applications.map((application) => (
            <DrawerRow
              key={application.id}
              id={application.id}
              panel={<ApplicationPanel application={application} />}
            >
              <td className={cn(CELL, "min-w-40")}>
                <button
                  type="button"
                  data-row-trigger
                  aria-haspopup="dialog"
                  className="cursor-pointer text-left font-sans text-sm font-bold underline-offset-4 focus-visible:underline"
                >
                  {application.name ?? "No name yet"}
                </button>
              </td>
              <td className={CELL}>{application.email ?? "–"}</td>
              <td className={cn(CELL, "min-w-40")}>{application.university ?? "–"}</td>
              <td className={cn(CELL, "min-w-32")}>{application.program ?? "–"}</td>
              <td className={CELL}>{APPLICATION_STATUS_LABELS[application.status]}</td>
              <td className={cn(CELL, "whitespace-nowrap")}>
                {application.submittedAt ? formatDateTime(application.submittedAt) : "–"}
              </td>
            </DrawerRow>
          ))}
        </tbody>
      </table>
    </div>
  );
}
