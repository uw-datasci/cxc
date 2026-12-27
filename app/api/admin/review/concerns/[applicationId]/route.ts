import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import { REVIEW_COPY } from "@/lib/constants/review";
import { ReviewService } from "@/server/review/review.service";

type Params = { applicationId: string };

/** Clears or disqualifies an application with a Concern. Body: `{ outcome, note, seenAt }`. */
export const POST = withAuth<Params>(
  async (request, { params }, auth) => {
    const { applicationId } = await params;
    const body = await request.json().catch(() => null);

    const result = await new ReviewService(auth.userId).resolveConcern(applicationId, {
      outcome: body?.outcome,
      note: body?.note,
      seenAt: body?.seenAt,
    });
    if (result.ok) return RaftResponse.ok({ ok: true });
    if (result.reason === "invalid_input") return RaftResponse.badRequest(result.message);
    return RaftResponse.json({ error: "Conflict", message: REVIEW_COPY.concernOutOfDate }, 409);
  },
  { minRole: "superadmin" }
);
