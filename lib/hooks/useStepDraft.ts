"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { ApplicationApiError, saveApplicationStep } from "@/lib/api/applications";
import { APPLICATION_ROUTES } from "@/lib/constants/application-form";
import type { Application, ApplicationStep } from "@/types/application";

export type DraftSaveStatus = "idle" | "saving" | "saved" | "error";

const AUTOSAVE_DELAY_MS = 800;

/**
 * Keeps one step of the application draft saved while the user edits it.
 *
 * - Changes are saved through `PUT /api/applications/steps/{step}` shortly after the user
 *   stops typing, so a refresh or a "Go back" never loses more than the last moment.
 * - Saves run one at a time, in order, so an older payload can never land after a newer one.
 * - Unsaved changes are flushed when the step unmounts and, with `keepalive`, when the page
 *   is hidden (refresh, tab close).
 * - `enabled: false` pauses saving, for values the server would reject (e.g. an answer over
 *   the word limit); the last valid draft stays saved.
 *
 * A save refused because the application was already submitted sends the user to the
 * confirmation screen.
 */
export function useStepDraft<T extends Record<string, unknown>>(
  step: ApplicationStep,
  values: T,
  { enabled = true }: { enabled?: boolean } = {}
) {
  const router = useRouter();
  const [status, setStatus] = useState<DraftSaveStatus>("idle");

  const latestRef = useRef(values);
  const enabledRef = useRef(enabled);
  /** Serialized payload the server last confirmed (initially what the page loaded with). */
  const savedKeyRef = useRef<string | null>(null);
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    latestRef.current = values;
    enabledRef.current = enabled;
    savedKeyRef.current ??= JSON.stringify(values);
  }, [values, enabled]);

  const handleError = useCallback(
    (error: unknown) => {
      if (error instanceof ApplicationApiError && error.status === 409) {
        router.replace(APPLICATION_ROUTES.submitted);
      }
    },
    [router]
  );

  /** Saves the latest values now (after any save in flight). Rejects if the save fails. */
  const save = useCallback((): Promise<Application | null> => {
    const run = queueRef.current.then(async () => {
      const payload = latestRef.current;
      const key = JSON.stringify(payload);
      if (key === savedKeyRef.current) return null;

      setStatus("saving");
      try {
        const application = await saveApplicationStep(step, payload);
        savedKeyRef.current = key;
        setStatus("saved");
        return application;
      } catch (error) {
        setStatus("error");
        handleError(error);
        throw error;
      }
    });
    queueRef.current = run.catch(() => undefined);
    return run;
  }, [step, handleError]);

  // Debounced autosave.
  useEffect(() => {
    if (!enabled || savedKeyRef.current === null) return;
    if (JSON.stringify(values) === savedKeyRef.current) return;

    const timer = setTimeout(() => {
      save().catch(() => undefined);
    }, AUTOSAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [values, enabled, save]);

  // Flush on page hide (keepalive outlives the page) and on unmount (in-app navigation).
  useEffect(() => {
    const isDirty = () =>
      enabledRef.current && JSON.stringify(latestRef.current) !== savedKeyRef.current;

    const onPageHide = () => {
      if (!isDirty()) return;
      // Bypasses the queue: the page may be gone before a queued save would start.
      saveApplicationStep(step, latestRef.current, { keepalive: true }).catch(() => undefined);
    };

    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      if (isDirty()) save().catch(() => undefined);
    };
  }, [step, save]);

  return { status, save };
}
