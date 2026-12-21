import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import { REVIEWER_MIN_ROLE } from "@/lib/auth/roles";
import { REVIEW_COPY } from "@/lib/constants/review";
import { ReviewService } from "@/server/review/review.service";

type Params = { applicationId: string };

/** Hands the application back because the caller knows the applicant. */
export const POST = withAuth<Params>(
  async (_request, { params }, auth) => {
    const { applicationId } = await params;
    const recused = await new ReviewService(auth.userId).recuse(applicationId);
    if (recused) return RaftResponse.ok({ ok: true });
    return RaftResponse.json({ error: "Conflict", message: REVIEW_COPY.leaseLost }, 409);
  },
  { minRole: REVIEWER_MIN_ROLE }
);
