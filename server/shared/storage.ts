import "server-only";

import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  NotFound,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { getStorageConfig } from "@/config/server";

/**
 * Neon Object Storage (S3-compatible). Each file feature extends {@link StorageService}
 * with its own bucket and {@link FilePolicy}.
 */

/** A parsed value, or an error message for the client. */
export type Parsed<T> = { ok: true; value: T } | { ok: false; message: string };

/** An accepted file type. */
export interface FileType {
  contentType: string;
  /** Without the dot. */
  extension: string;
  /** Shown to users, e.g. "PDF". */
  name: string;
  /** Bytes a real file of this type contains; every run must match. */
  signature: readonly { offset?: number; bytes: readonly number[] }[];
}

/** What a storage feature accepts. */
export interface FilePolicy {
  /** Shown to users, e.g. "resume". */
  label: string;
  maxBytes: number;
  types: readonly FileType[];
}

/** A presigned URL the browser uploads one object to. */
export interface UploadTicket {
  key: string;
  uploadUrl: string;
  expiresAt: string;
}

/** The file a client says it will upload. */
export interface DeclaredFile {
  type: FileType;
  size: number;
}

export const PDF: FileType = {
  contentType: "application/pdf",
  extension: "pdf",
  name: "PDF",
  signature: [{ bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] }], // "%PDF-"
};

export const JPEG: FileType = {
  contentType: "image/jpeg",
  extension: "jpg",
  name: "JPEG",
  signature: [{ bytes: [0xff, 0xd8, 0xff] }],
};

export const PNG: FileType = {
  contentType: "image/png",
  extension: "png",
  name: "PNG",
  signature: [{ bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] }],
};

export const WEBP: FileType = {
  contentType: "image/webp",
  extension: "webp",
  name: "WebP",
  signature: [
    { bytes: [0x52, 0x49, 0x46, 0x46] }, // "RIFF"
    { offset: 8, bytes: [0x57, 0x45, 0x42, 0x50] }, // "WEBP"
  ],
};

const MEGABYTE = 1024 * 1024;
/** S3's limit per `DeleteObjects` request. */
const DELETE_BATCH_SIZE = 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

let sharedClient: S3Client | undefined;

/** One shared client, created on first use so only file features need the secrets. */
function storageClient(): S3Client {
  if (!sharedClient) {
    const config = getStorageConfig();
    sharedClient = new S3Client({
      endpoint: config.endpoint,
      region: config.region,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
      forcePathStyle: true,
      // Per Neon's docs: avoids checksum errors on presigned requests.
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    });
  }
  return sharedClient;
}

/**
 * Base class for a storage feature: one bucket, one policy. Subclasses own the key layout
 * and expose only their use cases.
 */
export abstract class StorageService {
  protected constructor(
    protected readonly bucket: string,
    protected readonly policy: FilePolicy
  ) {}

  /** Validates the `{ contentType, size }` a client sends before uploading. */
  protected parseDeclaredFile(input: unknown): Parsed<DeclaredFile> {
    if (typeof input !== "object" || input === null || Array.isArray(input)) {
      return { ok: false, message: "Body must be a JSON object." };
    }
    const { contentType, size } = input as Record<string, unknown>;

    const type = this.policy.types.find((candidate) => candidate.contentType === contentType);
    if (!type) return { ok: false, message: this.wrongTypeMessage() };
    if (typeof size !== "number" || !Number.isInteger(size) || size <= 0) {
      return { ok: false, message: "size must be the file size in bytes." };
    }
    if (size > this.policy.maxBytes) return { ok: false, message: this.tooLargeMessage() };
    return { ok: true, value: { type, size } };
  }

  /** Why the stored object breaks the policy, or `null`. Checks the real bytes. */
  protected async checkStoredFile(key: string): Promise<string | null> {
    const head = await this.head(key);
    if (!head) {
      return `We couldn't find your uploaded ${this.policy.label}. Please try uploading it again.`;
    }
    if (head.size > this.policy.maxBytes) return this.tooLargeMessage();

    const type = this.policy.types.find(
      (candidate) => candidate.contentType === head.contentType
    );
    if (!type || head.size === 0) return this.wrongTypeMessage();

    const length = Math.max(
      ...type.signature.map(({ offset = 0, bytes }) => offset + bytes.length)
    );
    const prefix = await this.readPrefix(key, length);
    const matches = type.signature.every(({ offset = 0, bytes }) =>
      bytes.every((byte, index) => prefix[offset + index] === byte)
    );
    return matches ? null : this.wrongTypeMessage();
  }

  /** A new random key: `{prefix}/{uuid}.{ext}`. */
  protected objectKey(prefix: string, type: FileType): string {
    return `${prefix}/${crypto.randomUUID()}.${type.extension}`;
  }

  /** Whether `key` is one {@link objectKey} could have made for `prefix`. */
  protected isKeyUnder(prefix: string, key: string): boolean {
    const folder = `${prefix}/`;
    if (!key.startsWith(folder)) return false;

    const [id, extension, ...rest] = key.slice(folder.length).split(".");
    return (
      rest.length === 0 &&
      id !== undefined &&
      UUID.test(id) &&
      this.policy.types.some((type) => type.extension === extension)
    );
  }

  protected tooLargeMessage(): string {
    return `Your ${this.policy.label} must be ${this.policy.maxBytes / MEGABYTE} MB or smaller.`;
  }

  /** E.g. "Your photo must be a JPEG, PNG, or WebP." */
  protected wrongTypeMessage(): string {
    const names = this.policy.types.map((type) => type.name);
    const list =
      names.length <= 2
        ? names.join(" or ")
        : `${names.slice(0, -1).join(", ")}, or ${names.at(-1)}`;
    return `Your ${this.policy.label} must be a ${list}.`;
  }

  /** A URL the browser can `PUT` the file to. Type and size are signed, so they must match. */
  protected async presignUpload(
    key: string,
    file: DeclaredFile,
    ttlSeconds: number
  ): Promise<UploadTicket> {
    const uploadUrl = await getSignedUrl(
      storageClient(),
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ContentType: file.type.contentType,
        ContentLength: file.size,
      }),
      { expiresIn: ttlSeconds, signableHeaders: new Set(["content-type", "content-length"]) }
    );
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString();
    return { key, uploadUrl, expiresAt };
  }

  /** Uploads from the server. */
  protected async put(
    key: string,
    body: Uint8Array,
    type: FileType,
    options: { cacheControl?: string } = {}
  ): Promise<void> {
    await storageClient().send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: type.contentType,
        CacheControl: options.cacheControl,
      })
    );
  }

  /** A short-lived read URL. `downloadName` makes browsers save it under that name. */
  protected async getDownloadUrl(
    key: string,
    ttlSeconds: number,
    options: { downloadName?: string } = {}
  ): Promise<string> {
    const filename = options.downloadName?.replace(/["\\\r\n]/g, "");
    return getSignedUrl(
      storageClient(),
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ResponseContentDisposition: filename ? `attachment; filename="${filename}"` : undefined,
      }),
      { expiresIn: ttlSeconds }
    );
  }

  /** Size and type of a stored object, or `null` if it does not exist. */
  protected async head(
    key: string
  ): Promise<{ size: number; contentType: string | null } | null> {
    try {
      const head = await storageClient().send(
        new HeadObjectCommand({ Bucket: this.bucket, Key: key })
      );
      return { size: head.ContentLength ?? 0, contentType: head.ContentType ?? null };
    } catch (error) {
      if (error instanceof NotFound || httpStatus(error) === 404) return null;
      throw error;
    }
  }

  /** Every key under `prefix`. */
  protected async list(prefix: string): Promise<string[]> {
    const keys: string[] = [];
    let continuationToken: string | undefined;
    do {
      const page = await storageClient().send(
        new ListObjectsV2Command({
          Bucket: this.bucket,
          Prefix: prefix,
          ContinuationToken: continuationToken,
        })
      );
      for (const object of page.Contents ?? []) if (object.Key) keys.push(object.Key);
      continuationToken = page.IsTruncated ? page.NextContinuationToken : undefined;
    } while (continuationToken);
    return keys;
  }

  /** Deletes objects; missing keys are ignored. */
  protected async delete(keys: string | readonly string[]): Promise<void> {
    const all = typeof keys === "string" ? [keys] : keys;
    if (all.length === 1) {
      await storageClient().send(new DeleteObjectCommand({ Bucket: this.bucket, Key: all[0] }));
      return;
    }

    for (let start = 0; start < all.length; start += DELETE_BATCH_SIZE) {
      const batch = all.slice(start, start + DELETE_BATCH_SIZE);
      const result = await storageClient().send(
        new DeleteObjectsCommand({
          Bucket: this.bucket,
          Delete: { Objects: batch.map((Key) => ({ Key })), Quiet: true },
        })
      );
      const failed = result.Errors ?? [];
      if (failed.length > 0) {
        throw new Error(
          `Failed to delete ${failed.length} object(s) from "${this.bucket}": ` +
            failed.map((error) => `${error.Key} (${error.Code})`).join(", ")
        );
      }
    }
  }

  /** {@link delete} for cleanup: logs failures instead of throwing. */
  protected async discard(keys: string | readonly string[]): Promise<void> {
    try {
      await this.delete(keys);
    } catch (error) {
      console.error(`Failed to discard from "${this.bucket}":`, keys, error);
    }
  }

  /** The first `length` bytes of an object. */
  private async readPrefix(key: string, length: number): Promise<Uint8Array> {
    const object = await storageClient().send(
      new GetObjectCommand({ Bucket: this.bucket, Key: key, Range: `bytes=0-${length - 1}` })
    );
    return object.Body ? object.Body.transformToByteArray() : new Uint8Array();
  }
}

/** Some S3-compatible stores don't raise `NotFound` for a HEAD 404. */
function httpStatus(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null || !("$metadata" in error)) return undefined;
  return (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
}
