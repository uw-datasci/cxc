import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import { ADMISSIONS_COPY } from "@/lib/constants/admissions";
import { AdmissionsService } from "@/server/admissions/admissions.service";

/** Starts the next offer round as a draft. Body: `{ size, rsvpDate, scoreMode }`. */
export const POST = withAuth(
  async (request, _context, auth) => {
    const body = await request.json().catch(() => null);

    const result = await new AdmissionsService(auth.userId).createRound(body);
    if (result.ok) return RaftResponse.ok({ id: result.id });
    if (result.reason === "invalid_input") return RaftResponse.badRequest(result.message);
    return RaftResponse.json({ error: "Conflict", message: ADMISSIONS_COPY.draftExists }, 409);
  },
  { minRole: "superadmin" }
);
