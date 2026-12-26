import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import { ADMISSIONS_COPY } from "@/lib/constants/admissions";
import { AdmissionsService } from "@/server/admissions/admissions.service";

type Params = { roundId: string };

const notFound = () =>
  RaftResponse.json({ error: "Not found", message: ADMISSIONS_COPY.roundNotFound }, 404);

/** Changes a draft round's settings. Body: `{ size, rsvpDate, scoreMode }`. */
export const PUT = withAuth<Params>(
  async (request, { params }, auth) => {
    const { roundId } = await params;
    const body = await request.json().catch(() => null);

    const result = await new AdmissionsService(auth.userId).updateRound(roundId, body);
    if (result.ok) return RaftResponse.ok({ ok: true });
    if (result.reason === "invalid_input") return RaftResponse.badRequest(result.message);
    return notFound();
  },
  { minRole: "superadmin" }
);

/** Deletes a draft round and its overrides. */
export const DELETE = withAuth<Params>(
  async (_request, { params }, auth) => {
    const { roundId } = await params;
    const deleted = await new AdmissionsService(auth.userId).deleteRound(roundId);
    return deleted ? RaftResponse.ok({ ok: true }) : notFound();
  },
  { minRole: "superadmin" }
);
