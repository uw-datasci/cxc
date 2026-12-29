import type { Metadata } from "next";
import Link from "next/link";

import { ReviewFlagNotes, ReviewScores } from "@/components/review/ReviewScores";
import { StaffPageHeader } from "@/components/staff/StaffPageHeader";
import { Button } from "@/components/ui/button";
import { reviewRubric } from "@/config/review-rubric";
import { applicationReference, REVIEW_ROUTES } from "@/lib/constants/review";
import { requireStaffPage } from "@/lib/staff/guard";
import { formatDateTime } from "@/lib/utils/date";
import { ReviewService } from "@/server/review/review.service";

export const metadata: Metadata = { title: "My reviews" };

export default async function MyReviewsPage() {
  const auth = await requireStaffPage("/admin/review/mine");
  const reviews = await new ReviewService(auth.userId).findMine();

  return (
    <div className="flex max-w-5xl flex-col gap-8">
      <StaffPageHeader
        href="/admin/review/mine"
        role={auth.role}
        description={
          reviews.length === 1 ? "1 review so far." : `${reviews.length} reviews so far.`
        }
      />
      {reviews.length > 0 ? (
        <ul className="divide-y divide-border border border-border bg-card">
          {reviews.map((review) => (
            <li
              key={review.id}
              className="flex flex-wrap items-start justify-between gap-4 px-5 py-4"
            >
              <div className="flex min-w-0 flex-col gap-2">
                <p className="font-mono text-sm">
                  <strong>{applicationReference(review.applicationId)}</strong>{" "}
                  <span className="text-muted-foreground">
                    {formatDateTime(review.submittedAt)}
                  </span>
                </p>
                <ReviewScores {...review} />
                <ReviewFlagNotes {...review} />
              </div>
              {reviewRubric.editsAllowed ? (
                <Button asChild size="sm" variant="outline">
                  <Link href={`${REVIEW_ROUTES.mine}/${review.id}`} prefetch={false}>
                    Edit
                    <span className="sr-only">
                      {" "}
                      {applicationReference(review.applicationId)}
                    </span>
                  </Link>
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
