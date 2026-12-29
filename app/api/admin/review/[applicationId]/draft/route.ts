import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import { REVIEWER_MIN_ROLE } from "@/lib/auth/roles";
import { REVIEW_COPY } from "@/lib/constants/review";
import { ReviewService } from "@/server/review/review.service";

type Params = { applicationId: string };

/** Saves scores before submitting. Body: `{ scores }`. Responds with the resume section once it unlocks. */
export const PUT = withAuth<Params>(
  async (request, { params }, auth) => {
    const { applicationId } = await params;
    const body = await request.json().catch(() => null);

    const result = await new ReviewService(auth.userId).saveDraft(applicationId, body?.scores);
    if (result.ok) return RaftResponse.ok({ resume: result.resume });
    if (result.reason === "invalid_input") return RaftResponse.badRequest(result.message);
    return RaftResponse.json({ error: "Conflict", message: REVIEW_COPY.leaseLost }, 409);
  },
  { minRole: REVIEWER_MIN_ROLE }
);
