import { RaftResponse } from "@uw-datasci/raft";

import { withAuth } from "@/lib/auth/guard";
import {
  APPLICATIONS_CLOSED_COPY,
  APPLICATIONS_NOT_OPEN_COPY,
  STAFF_APPLY_COPY,
} from "@/lib/constants/application-form";
import { applicationService } from "@/server/applications/applications.service";
import { RateLimiter } from "@/server/shared/rate-limit";

/** Each user may start at most this many resume uploads per window. */
const RESUME_UPLOAD_RATE_LIMIT = 10;
const RESUME_UPLOAD_RATE_WINDOW_MS = 10 * 60 * 1000;

const rateLimiter = new RateLimiter(RESUME_UPLOAD_RATE_LIMIT, RESUME_UPLOAD_RATE_WINDOW_MS);

/**
 * Starts a resume upload. Body: `{ contentType: "application/pdf", size: <bytes> }`.
 * Responds with a `UploadTicket`: `PUT` the file to `uploadUrl`, then confirm
 * it with `PUT /api/applications/resume`.
 */
export const POST = withAuth(async (request, _context, auth) => {
  const limit = rateLimiter.check(auth.userId);
  if (!limit.allowed) {
    return RaftResponse.json(
      {
        error: "Too Many Requests",
        message: `Too many uploads. Please try again in ${Math.ceil(limit.retryAfterSeconds / 60)} minute(s).`,
      },
      429
    );
  }

  const body: unknown = await request.json().catch(() => null);
  if (body === null) return RaftResponse.badRequest("Body must be valid JSON.");

  const result = await applicationService.createResumeUpload(auth, body);
  if (result.ok) return RaftResponse.ok(result.upload);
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
