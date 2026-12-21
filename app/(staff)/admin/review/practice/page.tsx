import type { Metadata } from "next";

import { PracticeComparisonTable } from "@/components/review/practice/PracticeComparisonTable";
import { PracticeForm } from "@/components/review/practice/PracticeForm";
import { StartReviewButton } from "@/components/review/StartReviewButton";
import { StaffPageHeader } from "@/components/staff/StaffPageHeader";
import { reviewRubric } from "@/config/review-rubric";
import type { Role } from "@/lib/auth/roles";
import { requireStaffPage } from "@/lib/staff/guard";
import { PracticeService } from "@/server/review/practice.service";
import type { PracticeComparison, PracticeProgress } from "@/types/review";

export const metadata: Metadata = { title: "Practice" };

export default async function PracticePage() {
  const auth = await requireStaffPage("/admin/review/practice");
  const practice = new PracticeService(auth.userId);
  const [session, progress] = await Promise.all([practice.next(), practice.progress()]);

  if (!session) {
    return <PracticeDone comparisons={await practice.compareMine()} role={auth.role} />;
  }

  const { view, position } = session;
  return (
    <div className="flex max-w-6xl flex-col gap-8">
      <StaffPageHeader
        href="/admin/review/practice"
        role={auth.role}
        description="Everyone scores the same made-up applications, so we can see where we read the rubric differently. None of these are real people, and nothing here counts."
      />
      <PracticeStatus progress={progress} position={position} />
      <dl className="flex flex-wrap gap-x-10 gap-y-4 font-mono text-sm">
        <Detail label="Program" value={view.program} />
        <Detail label="Level of study" value={view.yearOfStudy} />
      </dl>
      <PracticeForm key={view.applicationId} session={session} />
    </div>
  );
}

type PracticeDoneProps = { comparisons: PracticeComparison[]; role: Role };

function PracticeDone({ comparisons, role }: PracticeDoneProps) {
  const waiting = comparisons.every(({ othersAverage }) => othersAverage === null);

  return (
    <div className="flex max-w-5xl flex-col gap-8">
      <StaffPageHeader
        href="/admin/review/practice"
        role={role}
        description={`You've scored all ${comparisons.length}. There are no right answers: where you're far from the others, talk about how you each read the rubric.`}
      />
      <PracticeComparisonTable rows={comparisons} />
      <p className="max-w-prose font-mono text-xs leading-relaxed">
        {waiting
          ? "Nobody else has scored these yet. Come back later to compare."
          : `Marked when you're ${reviewRubric.thirdReviewGap} or more away from the others' average.`}
      </p>
      <StartReviewButton />
    </div>
  );
}

function PracticeStatus({
  progress: { done, total },
  position,
}: {
  progress: PracticeProgress;
  position: number;
}) {
  return (
    <div className="flex max-w-md flex-col gap-2">
      <p className="font-mono text-sm">
        <strong>
          Application {position} of {total}
        </strong>
        , {done} done
      </p>
      <div aria-hidden className="flex h-2 gap-0.5">
        {Array.from({ length: total }, (_, index) => (
          <div key={index} className={`flex-1 ${index < done ? "bg-primary" : "bg-border"}`} />
        ))}
      </div>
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
