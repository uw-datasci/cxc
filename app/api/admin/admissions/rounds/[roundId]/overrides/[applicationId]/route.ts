import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import { ADMISSIONS_COPY } from "@/lib/constants/admissions";
import { AdmissionsService } from "@/server/admissions/admissions.service";

type Params = { roundId: string; applicationId: string };

/** Includes or excludes someone. Body: `{ action, reason }`. */
export const PUT = withAuth<Params>(
  async (request, { params }, auth) => {
    const { roundId, applicationId } = await params;
    const body = await request.json().catch(() => null);

    const result = await new AdmissionsService(auth.userId).setOverride(
      roundId,
      applicationId,
      body
    );
    if (result.ok) return RaftResponse.ok({ ok: true });
    if (result.reason === "invalid_input") return RaftResponse.badRequest(result.message);
    return RaftResponse.json(
      { error: "Conflict", message: ADMISSIONS_COPY.overrideNotEligible },
      409
    );
  },
  { minRole: "superadmin" }
);

/** Undoes an include or exclude. */
export const DELETE = withAuth<Params>(
  async (_request, { params }, auth) => {
    const { roundId, applicationId } = await params;
    await new AdmissionsService(auth.userId).removeOverride(roundId, applicationId);
    return RaftResponse.ok({ ok: true });
  },
  { minRole: "superadmin" }
);
