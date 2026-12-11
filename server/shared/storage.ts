import "server-only";

import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  NotFound,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { getStorageConfig } from "@/config/server";

/**
 * Neon Object Storage, through its S3-compatible API (path-style addressing and SigV4
 * only; see neon.com/docs/storage).
 *
 * Infrastructure only: no business rules, and no knowledge of which keys belong to whom.
 * The client is created on first use so the `AWS_*` / `S3_BUCKET` secrets are only required by
 * the features that store files.
 */

let client: S3Client | undefined;

function storage(): { client: S3Client; bucket: string } {
  const config = getStorageConfig();
  client ??= new S3Client({
    endpoint: config.endpoint,
    region: config.region,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
    forcePathStyle: true,
    // Neon's guidance: avoids checksum failures on presigned and empty-body requests.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  return { client, bucket: config.bucket };
}

/**
 * A URL the browser can `PUT` one object to directly. `Content-Type` and `Content-Length`
 * are signed, so the upload must send exactly these values or storage rejects it.
 */
export async function createPresignedPut(input: {
  key: string;
  contentType: string;
  contentLength: number;
  expiresInSeconds: number;
}): Promise<string> {
  const { client, bucket } = storage();
  return getSignedUrl(
    client,
    new PutObjectCommand({
      Bucket: bucket,
      Key: input.key,
      ContentType: input.contentType,
      ContentLength: input.contentLength,
    }),
    {
      expiresIn: input.expiresInSeconds,
      signableHeaders: new Set(["content-type", "content-length"]),
    }
  );
}

/** Size and type of a stored object, or `null` if it does not exist. */
export async function headObject(
  key: string
): Promise<{ size: number; contentType: string | null } | null> {
  const { client, bucket } = storage();
  try {
    const head = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    return { size: head.ContentLength ?? 0, contentType: head.ContentType ?? null };
  } catch (error) {
    if (error instanceof NotFound || isNotFoundStatus(error)) return null;
    throw error;
  }
}

/** The first `length` bytes of an object (for file-signature checks). */
export async function readObjectPrefix(key: string, length: number): Promise<Uint8Array> {
  const { client, bucket } = storage();
  const object = await client.send(
    new GetObjectCommand({ Bucket: bucket, Key: key, Range: `bytes=0-${length - 1}` })
  );
  return object.Body ? object.Body.transformToByteArray() : new Uint8Array();
}

/** Deletes an object. Deleting a missing key succeeds, as in S3. */
export async function deleteObject(key: string): Promise<void> {
  const { client, bucket } = storage();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

/**
 * A HEAD 404 has no body, so S3-compatible stores do not always surface it as the SDK's
 * `NotFound` class; fall back to the response status.
 */
function isNotFoundStatus(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "$metadata" in error &&
    (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode === 404
  );
}
