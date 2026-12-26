import type { Metadata } from "next";

import { PracticeResults } from "@/components/review/practice/PracticeResults";
import { ReviewStats } from "@/components/review/stats/ReviewStats";
import { StaffPageHeader } from "@/components/staff/StaffPageHeader";
import { requireStaffPage } from "@/lib/staff/guard";
import { PracticeService } from "@/server/review/practice.service";
import { ReviewStatsService } from "@/server/review/review-stats.service";

export const metadata: Metadata = { title: "Review stats" };

export default async function ReviewStatsPage() {
  const auth = await requireStaffPage("/admin/review/stats");
  const practice = new PracticeService(auth.userId);
  const [stats, results, progress] = await Promise.all([
    new ReviewStatsService(auth.userId).get(),
    practice.results(),
    practice.progress(),
  ]);

  return (
    <div className="flex max-w-6xl flex-col gap-8">
      <StaffPageHeader
        href="/admin/review/stats"
        role={auth.role}
        description="How far along review is, and who might be reading the rubric differently. A highlight is a reason to talk to someone, not a verdict."
      />
      <ReviewStats initial={stats} />
      <PracticeResults results={results} progress={progress} />
    </div>
  );
}
