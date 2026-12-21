import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import { REVIEWER_MIN_ROLE } from "@/lib/auth/roles";
import { REVIEW_COPY } from "@/lib/constants/review";
import { ReviewService } from "@/server/review/review.service";

type Params = { reviewId: string };

/** Changes one of the caller's own reviews. Body: `{ scores, flags }`. */
export const PUT = withAuth<Params>(
  async (request, { params }, auth) => {
    const { reviewId } = await params;
    const body = await request.json().catch(() => null);

    const result = await new ReviewService(auth.userId).edit(reviewId, {
      scores: body?.scores,
      flags: body?.flags,
    });
    if (result.ok) return RaftResponse.ok({ ok: true });

    switch (result.reason) {
      case "invalid_input":
        return RaftResponse.badRequest(result.message);
      case "edits_closed":
        return RaftResponse.forbidden(REVIEW_COPY.editsClosed);
      case "not_found":
        return RaftResponse.notFound();
    }
  },
  { minRole: REVIEWER_MIN_ROLE }
);
