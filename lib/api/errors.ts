type ErrorBody = { error?: string; message?: string; missing?: string[] };

/** The message (and any `missing` fields) from a failed API response. */
export async function readApiError(
  response: Response,
  fallback: string
): Promise<{ message: string; missing: string[] }> {
  const body = (await response.json().catch(() => null)) as ErrorBody | null;
  return { message: body?.message ?? body?.error ?? fallback, missing: body?.missing ?? [] };
}
