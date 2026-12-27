import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import { ReviewService } from "@/server/review/review.service";

type Params = { applicationId: string };

/** Who sent an application that has a Concern. 404 for any other application. */
export const GET = withAuth<Params>(
  async (_request, { params }, auth) => {
    const { applicationId } = await params;
    const applicant = await new ReviewService(auth.userId).revealApplicant(applicationId);
    return applicant ? RaftResponse.ok(applicant) : RaftResponse.notFound();
  },
  { minRole: "superadmin" }
);
