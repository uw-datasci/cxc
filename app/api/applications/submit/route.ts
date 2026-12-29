import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import {
  APPLICATIONS_CLOSED_COPY,
  APPLICATIONS_NOT_OPEN_COPY,
  STAFF_APPLY_COPY,
} from "@/lib/constants/application-form";
import { applicationService } from "@/server/applications/applications.service";

/**
 * Submits the caller's draft. The body holds the agreements from the review step
 * (`ApplicationAgreements`); the required ones must be `true`. Fails with the list of missing
 * fields if the draft is incomplete.
 */
export const POST = withAuth(async (request, _context, auth) => {
  const body: unknown = await request.json().catch(() => null);
  if (body === null) return RaftResponse.badRequest("Body must be valid JSON.");

  const result = await applicationService.submit(auth, body);
  if (result.ok) return RaftResponse.ok(result.application);

  switch (result.reason) {
    case "staff":
      return RaftResponse.forbidden(STAFF_APPLY_COPY.apiMessage);
    case "not_open":
      return RaftResponse.forbidden(APPLICATIONS_NOT_OPEN_COPY.apiMessage);
    case "closed":
      return RaftResponse.forbidden(APPLICATIONS_CLOSED_COPY.apiMessage);
    case "not_started":
      return RaftResponse.notFound("No application yet");
    case "already_submitted":
      return RaftResponse.json(
        { error: "Conflict", message: "This application has already been submitted." },
        409
      );
    case "invalid_input":
      return RaftResponse.badRequest(result.message);
    case "agreements_required":
      return RaftResponse.badRequest(
        "Agree to the MLH Code of Conduct, the MLH data sharing terms, and the CxC Terms and Privacy Policy to submit."
      );
    case "incomplete":
      return RaftResponse.json(
        {
          error: "Bad Request",
          message: "Some required fields are missing.",
          missing: result.missing,
        },
        400
      );
  }
});
