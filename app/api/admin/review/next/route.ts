import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import { REVIEWER_MIN_ROLE } from "@/lib/auth/roles";
import { ReviewService } from "@/server/review/review.service";

/** Holds the next application for the caller; `applicationId` is null when none is left. */
export const POST = withAuth(
  async (_request, _context, auth) => {
    const applicationId = await new ReviewService(auth.userId).next();
    return RaftResponse.ok({ applicationId });
  },
  { minRole: REVIEWER_MIN_ROLE }
);
