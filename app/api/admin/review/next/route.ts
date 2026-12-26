import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import { REVIEWER_MIN_ROLE } from "@/lib/auth/roles";
import { REVIEW_COPY } from "@/lib/constants/review";
import { ReviewService } from "@/server/review/review.service";

/**
 * Holds the next application for the caller; `applicationId` is null when none is left. 409
 * while they still have practice to finish.
 */
export const POST = withAuth(
  async (_request, _context, auth) => {
    const result = await new ReviewService(auth.userId).next();
    if (result.ok) return RaftResponse.ok({ applicationId: result.applicationId });
    return RaftResponse.json({ error: "Conflict", message: REVIEW_COPY.practiceNeeded }, 409);
  },
  { minRole: REVIEWER_MIN_ROLE }
);
