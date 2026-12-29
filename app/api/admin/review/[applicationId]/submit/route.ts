import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import { REVIEWER_MIN_ROLE } from "@/lib/auth/roles";
import { REVIEW_COPY } from "@/lib/constants/review";
import { ReviewService } from "@/server/review/review.service";

type Params = { applicationId: string };

/** Submits the caller's review. Body: `{ scores, flags }`. */
export const POST = withAuth<Params>(
  async (request, { params }, auth) => {
    const { applicationId } = await params;
    const body = await request.json().catch(() => null);

    const result = await new ReviewService(auth.userId).submit(applicationId, {
      scores: body?.scores,
      flags: body?.flags,
    });
    if (result.ok) return RaftResponse.ok({ ok: true });

    switch (result.reason) {
      case "invalid_input":
        return RaftResponse.badRequest(result.message);
      case "already_reviewed":
        return RaftResponse.json(
          { error: "Conflict", message: REVIEW_COPY.alreadyReviewed },
          409
        );
      case "lease_lost":
        return RaftResponse.json({ error: "Conflict", message: REVIEW_COPY.leaseLost }, 409);
    }
  },
  { minRole: REVIEWER_MIN_ROLE }
);
