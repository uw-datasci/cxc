import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import { AdmissionsService } from "@/server/admissions/admissions.service";

/** The whole ranking as a CSV download. Query: `?score=adjusted|raw`, adjusted by default. */
export const GET = withAuth(
  async (request, _context, auth) => {
    const scoreMode =
      new URL(request.url).searchParams.get("score") === "raw" ? "raw" : "adjusted";

    const { filename, csv } = await new AdmissionsService(auth.userId).exportRanking(scoreMode);
    return RaftResponse.text(csv, "text/csv; charset=utf-8", 200, {
      headers: {
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  },
  { minRole: "superadmin" }
);
