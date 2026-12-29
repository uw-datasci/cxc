import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ReviewForm } from "@/components/review/ReviewForm";
import { StaffPageHeader } from "@/components/staff/StaffPageHeader";
import { applicationReference } from "@/lib/constants/review";
import { requireStaffPage } from "@/lib/staff/guard";
import { ReviewService } from "@/server/review/review.service";

export const metadata: Metadata = { title: "Edit review" };

export default async function EditReviewPage({
  params,
}: PageProps<"/admin/review/mine/[reviewId]">) {
  const auth = await requireStaffPage("/admin/review/mine");
  const { reviewId } = await params;
  const found = await new ReviewService(auth.userId).findMineForEdit(reviewId);
  if (!found) notFound();

  const { review, view } = found;
  return (
    <div className="flex max-w-6xl flex-col gap-8">
      <StaffPageHeader
        href="/admin/review/mine"
        role={auth.role}
        description={`Editing your review of application ${applicationReference(review.applicationId)}. The earlier version is kept.`}
      />
      <ReviewForm
        view={view}
        initialScores={review.scores}
        initialFlags={{ championNote: review.championNote, concern: review.concern }}
        reviewId={review.id}
      />
    </div>
  );
}
