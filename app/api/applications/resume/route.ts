import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import {
  APPLICATIONS_CLOSED_COPY,
  APPLICATIONS_NOT_OPEN_COPY,
  STAFF_APPLY_COPY,
} from "@/lib/constants/application-form";
import { applicationService } from "@/server/applications/applications.service";

/**
 * Attaches an uploaded resume to the caller's draft. Body: `{ key }`, the key from
 * `POST /api/applications/resume/upload-url`. The stored file is checked (PDF, size) before
 * it is attached, and the resume it replaces is deleted. Creates the draft if needed.
 */
export const PUT = withAuth(async (request, _context, auth) => {
  const body: unknown = await request.json().catch(() => null);
  if (body === null) return RaftResponse.badRequest("Body must be valid JSON.");

  const result = await applicationService.attachResume(auth, body);
  if (result.ok) return RaftResponse.ok(result.application);
  if (result.reason === "staff") return RaftResponse.forbidden(STAFF_APPLY_COPY.apiMessage);

  if (result.reason === "not_open") {
    return RaftResponse.forbidden(APPLICATIONS_NOT_OPEN_COPY.apiMessage);
  }
  if (result.reason === "closed") {
    return RaftResponse.forbidden(APPLICATIONS_CLOSED_COPY.apiMessage);
  }

  if (result.reason === "already_submitted") {
    return RaftResponse.json(
      { error: "Conflict", message: "This application has already been submitted." },
      409
    );
  }
  return RaftResponse.badRequest(result.message);
});
