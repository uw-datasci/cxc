import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import { AdmissionsService } from "@/server/admissions/admissions.service";

type Params = { applicationId: string };

/** A ranked application's answers and reviews. 404 while it is still being reviewed. */
export const GET = withAuth<Params>(
  async (_request, { params }, auth) => {
    const { applicationId } = await params;
    const detail = await new AdmissionsService(auth.userId).getApplication(applicationId);
    return detail ? RaftResponse.ok(detail) : RaftResponse.notFound();
  },
  { minRole: "organizer" }
);
