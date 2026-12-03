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

import { getR2Config } from "@/config/server";

/**
 * Cloudflare R2 object storage, through its S3-compatible API.
 *
 * Infrastructure only: no business rules, and no knowledge of which keys belong to whom.
 * The client is created on first use so the `R2_*` secrets are only required by the
 * features that store files.
 */

let client: S3Client | undefined;

function r2(): { client: S3Client; bucket: string } {
  const config = getR2Config();
  client ??= new S3Client({
    region: "auto",
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
    // R2 does not support the SDK's default flexible checksums on presigned uploads.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  return { client, bucket: config.bucketName };
}

/**
 * A URL the browser can `PUT` one object to directly. `Content-Type` and `Content-Length`
 * are signed, so the upload must send exactly these values or R2 rejects it.
 */
export async function createPresignedPut(input: {
  key: string;
  contentType: string;
  contentLength: number;
  expiresInSeconds: number;
}): Promise<string> {
  const { client, bucket } = r2();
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
  const { client, bucket } = r2();
  try {
    const head = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    return { size: head.ContentLength ?? 0, contentType: head.ContentType ?? null };
  } catch (error) {
    if (error instanceof NotFound) return null;
    throw error;
  }
}

/** The first `length` bytes of an object (for file-signature checks). */
export async function readObjectPrefix(key: string, length: number): Promise<Uint8Array> {
  const { client, bucket } = r2();
  const object = await client.send(
    new GetObjectCommand({ Bucket: bucket, Key: key, Range: `bytes=0-${length - 1}` })
  );
  return object.Body ? object.Body.transformToByteArray() : new Uint8Array();
}

/** Deletes an object. Deleting a missing key succeeds, as in S3. */
export async function deleteObject(key: string): Promise<void> {
  const { client, bucket } = r2();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}
