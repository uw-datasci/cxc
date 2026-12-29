import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import { REVIEWER_MIN_ROLE } from "@/lib/auth/roles";
import { REVIEW_COPY } from "@/lib/constants/review";
import { PracticeService } from "@/server/review/practice.service";

type Params = { practiceId: string };

/** Scores one practice application, for good. Body: `{ scores }`. */
export const POST = withAuth<Params>(
  async (request, { params }, auth) => {
    const { practiceId } = await params;
    const body = await request.json().catch(() => null);

    const result = await new PracticeService(auth.userId).submit(practiceId, body?.scores);
    if (result.ok) return RaftResponse.ok({ ok: true });
    if (result.reason === "invalid_input") return RaftResponse.badRequest(result.message);
    if (result.reason === "not_found") return RaftResponse.notFound();
    return RaftResponse.json({ error: "Conflict", message: REVIEW_COPY.practiceScored }, 409);
  },
  { minRole: REVIEWER_MIN_ROLE }
);
