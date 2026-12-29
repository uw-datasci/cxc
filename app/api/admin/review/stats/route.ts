import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import { ReviewStatsService } from "@/server/review/review-stats.service";

/** Review progress, reviewer metrics and score distributions, for the stats page's refresh. */
export const GET = withAuth(
  async (_request, _context, auth) =>
    RaftResponse.ok(await new ReviewStatsService(auth.userId).get()),
  { minRole: "organizer" }
);
