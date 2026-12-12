"use client";

import { CheckCircleIcon, FilePdfIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ApplicationApiError, uploadResume } from "@/lib/api/applications";
import { cn } from "@/lib/utils";
import { RESUME_CONTENT_TYPE, RESUME_MAX_BYTES, type Application } from "@/types/application";

const MAX_MB = RESUME_MAX_BYTES / (1024 * 1024);

type ResumeUploadProps = {
  /** The resume already on the application (`application.personal.resumeKey`). */
  resumeKey: string | null;
  /** Called with the updated application once a new resume is attached. */
  onUploaded?: (application: Application) => void;
  required?: boolean;
  /** An error from outside, e.g. "required" when the step is submitted without a resume. */
  error?: string | null;
  className?: string;
};

/**
 * Resume field of the application portal (step 2). Styled like {@link PortalTextField}: a
 * GREY field with a MID GREY bottom rule. Picking a PDF uploads it immediately, straight
 * to storage, with a progress bar; picking another one replaces it.
 */
export function ResumeUpload({
  resumeKey,
  onUploaded,
  required,
  error: externalError,
  className,
}: ResumeUploadProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [fileName, setFileName] = useState<string | null>(null);
  /** Name of the file being uploaded; `fileName` keeps the last successful one. */
  const [pendingName, setPendingName] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const uploading = progress !== null;
  const hasResume = Boolean(resumeKey) || fileName !== null;
  const shownError = error ?? externalError ?? null;
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;

  // Cancel an in-flight upload if the field unmounts (e.g. the user navigates away).
  useEffect(() => () => abortRef.current?.abort(), []);

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Reset so choosing the same file again (after an error) still fires `change`.
    event.target.value = "";
    if (!file || uploading) return;

    const problem = checkFile(file);
    if (problem) {
      setError(problem);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setError(null);
    setPendingName(file.name);
    setProgress(0);

    try {
      const application = await uploadResume(file, {
        onProgress: setProgress,
        signal: controller.signal,
      });
      setFileName(file.name);
      onUploaded?.(application);
    } catch (caught) {
      if (controller.signal.aborted) return;
      setError(
        caught instanceof ApplicationApiError
          ? caught.message
          : "We couldn't upload your resume. Please try again."
      );
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setPendingName(null);
        setProgress(null);
      }
    }
  }

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div
        className={cn(
          "flex min-h-14 items-center gap-3 border-b-[1.5px] border-muted-foreground bg-background py-2 pr-2 pl-4.5",
          "has-[input:focus-visible]:border-primary",
          shownError && "border-destructive"
        )}
      >
        {hasResume && !uploading ? (
          <CheckCircleIcon aria-hidden className="size-6 shrink-0 text-primary" />
        ) : (
          <FilePdfIcon aria-hidden className="size-6 shrink-0 text-muted-foreground" />
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <Label htmlFor={id} className="gap-1.25 text-base font-normal text-muted-foreground">
            Resume (PDF)
            {required && (
              <span aria-hidden className="font-bold text-primary">
                *
              </span>
            )}
          </Label>
          {(uploading || hasResume) && (
            <p className="truncate font-mono text-sm text-foreground" aria-live="polite">
              {uploading ? `Uploading ${pendingName}…` : (fileName ?? "Resume uploaded")}
            </p>
          )}
        </div>

        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={`${RESUME_CONTENT_TYPE},.pdf`}
          required={required && !hasResume}
          disabled={uploading}
          aria-invalid={shownError ? true : undefined}
          aria-describedby={shownError ? `${helpId} ${errorId}` : helpId}
          onChange={handleChange}
          className="sr-only"
        />
        <Button
          type="button"
          variant="outline"
          disabled={uploading}
          aria-busy={uploading || undefined}
          // The input above is the accessible control; this is its visible trigger.
          tabIndex={-1}
          aria-hidden
          onClick={() => inputRef.current?.click()}
          className="h-10 shrink-0 border-primary bg-card px-3 text-primary shadow-none hover:border-dark-blue hover:bg-card hover:text-dark-blue"
        >
          <UploadSimpleIcon aria-hidden />
          {hasResume ? "Replace" : "Upload"}
        </Button>
      </div>

      {uploading && (
        <div
          role="progressbar"
          aria-label="Resume upload progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          className="h-1 w-full bg-muted"
        >
          <div
            className="h-full bg-primary transition-[width] duration-150 ease-out motion-reduce:transition-none"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
      )}

      <p id={helpId} className="font-mono text-xs text-muted-foreground">
        PDF only, up to {MAX_MB} MB.
      </p>

      {shownError && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {shownError}
        </p>
      )}
    </div>
  );
}

/** Client-side pre-check; the server re-validates the stored file. */
function checkFile(file: File): string | null {
  const looksLikePdf =
    file.type === RESUME_CONTENT_TYPE || (file.type === "" && /\.pdf$/i.test(file.name));
  if (!looksLikePdf) return "Your resume must be a PDF.";
  if (file.size === 0) return "That file is empty. Please choose another PDF.";
  if (file.size > RESUME_MAX_BYTES) return `Your resume must be ${MAX_MB} MB or smaller.`;
  return null;
}
