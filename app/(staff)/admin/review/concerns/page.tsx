import type { Metadata } from "next";

import { ConcernCard } from "@/components/review/ConcernCard";
import { StaffPageHeader } from "@/components/staff/StaffPageHeader";
import { requireStaffPage } from "@/lib/staff/guard";
import { ReviewService } from "@/server/review/review.service";
import type { ConcernCase } from "@/types/review";

export const metadata: Metadata = { title: "Concerns" };

export default async function ConcernsPage() {
  const auth = await requireStaffPage("/admin/review/concerns");
  const concerns = await new ReviewService(auth.userId).listConcerns();

  return (
    <div className="flex max-w-5xl flex-col gap-10">
      <StaffPageHeader
        href="/admin/review/concerns"
        role={auth.role}
        description="Applications a reviewer raised a concern about. They can't get an offer until you clear them. Disqualified ones never will, and leave the review queue."
      />
      <ConcernList
        title="To settle"
        empty="Nothing to settle."
        concerns={concerns.filter(({ open }) => open)}
      />
      <ConcernList
        title="Settled"
        empty="Nothing settled yet."
        concerns={concerns.filter(({ open }) => !open)}
      />
    </div>
  );
}

type ConcernListProps = { title: string; empty: string; concerns: ConcernCase[] };

function ConcernList({ title, empty, concerns }: ConcernListProps) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-header-small font-bold uppercase">
        {title} ({concerns.length})
      </h2>
      {concerns.length === 0 ? <p className="font-mono text-sm">{empty}</p> : null}
      {concerns.map((concern) => (
        <ConcernCard key={concern.applicationId} concern={concern} />
      ))}
    </section>
  );
}
