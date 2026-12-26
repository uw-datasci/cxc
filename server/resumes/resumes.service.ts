import "server-only";

import { PDF, StorageService, type FilePolicy, type Parsed } from "@/server/shared/storage";
import { RESUME_MAX_BYTES } from "@/types/application";
import type { UploadTicket } from "@/types/storage";

const RESUME_BUCKET = "resumes";
const UPLOAD_TTL_SECONDS = 5 * 60;
const READ_TTL_SECONDS = 60;

const RESUME_POLICY: FilePolicy = {
  label: "resume",
  maxBytes: RESUME_MAX_BYTES,
  types: [PDF],
};

export type CreateUploadResult =
  { ok: true; upload: UploadTicket } | { ok: false; message: string };

/** A user's resume PDFs, stored at `{userId}/{uuid}.pdf` in the `resumes` bucket. */
export class ResumeService extends StorageService {
  constructor(private readonly userId: string) {
    super(RESUME_BUCKET, RESUME_POLICY);
  }

  /** Checks the declared file and returns a presigned upload URL. */
  async createUpload(input: unknown): Promise<CreateUploadResult> {
    const parsed = this.parseDeclaredFile(input);
    if (!parsed.ok) return parsed;

    const key = this.objectKey(this.userId, parsed.value.type);
    const upload = await this.presignUpload(key, parsed.value, UPLOAD_TTL_SECONDS);
    return { ok: true, upload };
  }

  /** Accepts only a key issued to this user. */
  parseKey(input: unknown): Parsed<string> {
    const key = typeof input === "object" && input !== null ? Reflect.get(input, "key") : null;
    if (typeof key !== "string" || !this.isOwnKey(key)) {
      return { ok: false, message: "key must be the key returned when the upload started." };
    }
    return { ok: true, value: key };
  }

  /** Whether `key` is one of this user's resumes. */
  isOwnKey(key: string): boolean {
    return this.isKeyUnder(this.userId, key);
  }

  /** Why the uploaded file is unusable, or `null`. */
  async verify(key: string): Promise<string | null> {
    return this.checkStoredFile(key);
  }

  /** A link that opens the resume for a minute, or `null` if the file isn't there. */
  async getReadUrl(key: string): Promise<string | null> {
    if (!this.isOwnKey(key) || !(await this.head(key))) return null;
    return this.getDownloadUrl(key, READ_TTL_SECONDS);
  }

  /** Best-effort delete; ignores keys that aren't this user's. */
  async remove(key: string): Promise<void> {
    if (this.isOwnKey(key)) await this.discard(key);
  }
}
