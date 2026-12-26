import type { Metadata } from "next";

import { ReviewForm } from "@/components/review/ReviewForm";
import { ReviewStart } from "@/components/review/ReviewStart";
import { StaffPageHeader } from "@/components/staff/StaffPageHeader";
import { applicationReference } from "@/lib/constants/review";
import { requireStaffPage } from "@/lib/staff/guard";
import { formatTime } from "@/lib/utils/date";
import { PracticeService } from "@/server/review/practice.service";
import { ReviewService } from "@/server/review/review.service";

export const metadata: Metadata = { title: "Review" };

/** Shows the application the reviewer holds. Opening the page never claims one. */
export default async function ReviewPage() {
  const auth = await requireStaffPage("/admin/review");
  const session = await new ReviewService(auth.userId).current();

  if (!session) {
    const practice = await new PracticeService(auth.userId).progress();
    return (
      <div className="flex max-w-6xl flex-col gap-10">
        <StaffPageHeader
          href="/admin/review"
          role={auth.role}
          description="You're not holding an application right now."
        />
        <ReviewStart practice={practice} />
      </div>
    );
  }

  const { view, draftScores, expiresAt } = session;
  return (
    <div className="flex max-w-6xl flex-col gap-8">
      <StaffPageHeader
        href="/admin/review"
        role={auth.role}
        description="Judge the thinking, not the prestige. A well-explained class project can beat a vague startup."
      />
      <dl className="flex flex-wrap gap-x-10 gap-y-4 font-mono text-sm">
        <Detail label="Application" value={applicationReference(view.applicationId)} />
        <Detail label="Program" value={view.program} />
        <Detail label="Level of study" value={view.yearOfStudy} />
        <Detail label="Held for you until" value={formatTime(expiresAt)} />
      </dl>
      <ReviewForm key={view.applicationId} view={view} initialScores={draftScores} />
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs tracking-widest uppercase">{label}</dt>
      <dd className="font-bold">{value ?? "Not given"}</dd>
    </div>
  );
}
