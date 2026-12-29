import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import { REVIEW_COPY } from "@/lib/constants/review";
import { applicationService } from "@/server/applications/applications.service";

type Params = { applicationId: string };

/** A link to an applicant's resume that works for a minute. */
export const GET = withAuth<Params>(
  async (_request, { params }, auth) => {
    const { applicationId } = await params;
    const url = await applicationService.getResumeUrl(auth.userId, applicationId);
    return url ? RaftResponse.ok({ url }) : RaftResponse.notFound(REVIEW_COPY.resumeMissing);
  },
  { minRole: "superadmin" }
);
