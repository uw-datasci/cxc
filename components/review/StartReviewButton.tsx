"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { claimNextApplication } from "@/lib/api/review";
import { REVIEW_COPY, REVIEW_ROUTES } from "@/lib/constants/review";

/** Holds an application for the reviewer, then opens it. */
export function StartReviewButton({ label = "Start reviewing" }: { label?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleClick() {
    setPending(true);
    setMessage(null);
    try {
      const applicationId = await claimNextApplication();
      if (applicationId) {
        router.push(REVIEW_ROUTES.review);
        router.refresh();
        return;
      }
      setMessage(REVIEW_COPY.queueEmpty);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.");
    }
    setPending(false);
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <Button
        size="lg"
        onClick={handleClick}
        disabled={pending}
        className="px-8 tracking-widest uppercase"
      >
        {label}
      </Button>
      {message ? (
        <p role="status" className="font-mono text-sm">
          {message}
        </p>
      ) : null}
    </div>
  );
}
