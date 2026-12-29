import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import { REVIEWER_MIN_ROLE } from "@/lib/auth/roles";
import { REVIEW_COPY } from "@/lib/constants/review";
import { ReviewService } from "@/server/review/review.service";

type Params = { applicationId: string };

/** A resume link that works for a minute. Refused until the written answers are scored. */
export const GET = withAuth<Params>(
  async (_request, { params }, auth) => {
    const { applicationId } = await params;
    const result = await new ReviewService(auth.userId).resumeLink(applicationId);
    if (result.ok) return RaftResponse.ok({ url: result.url });
    if (result.reason === "locked") return RaftResponse.forbidden(REVIEW_COPY.resumeLocked);
    return RaftResponse.notFound(REVIEW_COPY.resumeMissing);
  },
  { minRole: REVIEWER_MIN_ROLE }
);
