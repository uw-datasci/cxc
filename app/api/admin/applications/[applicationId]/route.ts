import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import { applicationService } from "@/server/applications/applications.service";

type Params = { applicationId: string };

/** Anyone's application in full, drafts included. */
export const GET = withAuth<Params>(
  async (_request, { params }, auth) => {
    const { applicationId } = await params;
    const application = await applicationService.getById(auth.userId, applicationId);
    return application ? RaftResponse.ok(application) : RaftResponse.notFound();
  },
  { minRole: "superadmin" }
);
