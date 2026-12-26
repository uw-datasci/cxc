import type { Metadata } from "next";

import { ReviewStart } from "@/components/review/ReviewStart";
import { StaffPageHeader } from "@/components/staff/StaffPageHeader";
import { requireStaffPage } from "@/lib/staff/guard";
import { PracticeService } from "@/server/review/practice.service";
import { ReviewService } from "@/server/review/review.service";

export const metadata: Metadata = { title: "Applications" };

export default async function ApplicationsAdminPage() {
  const auth = await requireStaffPage("/admin/applications");
  const reviews = new ReviewService(auth.userId);
  const [status, current, practice] = await Promise.all([
    reviews.queueStatus(),
    reviews.current(),
    new PracticeService(auth.userId).progress(),
  ]);

  const stats = [
    { label: "Submitted", value: status.submitted },
    { label: "Fully reviewed", value: status.complete },
    { label: "Need a third review", value: status.needsThird },
    { label: "Open to you", value: status.available },
    { label: "Reviewed by you", value: status.mine },
  ];

  return (
    <div className="flex max-w-5xl flex-col gap-10">
      <StaffPageHeader
        href="/admin/applications"
        role={auth.role}
        description="Every application is scored by two reviewers, and by a third when those two disagree. You get one at a time, without the applicant's name."
      />
      <dl className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-3 lg:grid-cols-5">
        {stats.map(({ label, value }) => (
          <div
            key={label}
            className="flex flex-col-reverse justify-end gap-1 bg-card p-5 last:col-span-2 lg:last:col-span-1"
          >
            <dt className="font-mono text-xs tracking-widest uppercase">{label}</dt>
            <dd className="text-header-main font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      <ReviewStart holding={current !== null} practice={practice} />
    </div>
  );
}
