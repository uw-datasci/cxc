"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { reviewRubric } from "@/config/review-rubric";
import { submitPractice } from "@/lib/api/review";
import type { CriterionScores, PracticeSession } from "@/types/review";

import { CriterionSections } from "../CriterionSections";

/**
 * The review screen for a practice application: no flags, no saved draft, and the score is
 * final. Render it with a `key` per application.
 */
export function PracticeForm({ session }: { session: PracticeSession }) {
  const { view, resumeText, writtenCriteria } = session;
  const router = useRouter();
  const [scores, setScores] = useState<Partial<CriterionScores>>(view.automaticScores);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const unlocked = writtenCriteria.every((id) => scores[id] !== undefined);
  const complete = reviewRubric.criteria.every(({ id }) => scores[id] !== undefined);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await submitPractice(view.applicationId, scores);
      window.scrollTo({ top: 0 });
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Something went wrong.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-8">
      <CriterionSections
        view={view}
        resume={unlocked ? view.resume : null}
        resumeText={resumeText}
        scores={scores}
        onScore={(id, score) => setScores({ ...scores, [id]: score })}
      />
      {error ? (
        <p role="alert" className="border border-destructive bg-card p-5 font-mono text-sm">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-4">
        <Button
          type="submit"
          size="lg"
          disabled={!complete || pending}
          className="px-8 tracking-widest uppercase"
        >
          Submit and next
        </Button>
        <p className="font-mono text-xs">You can&apos;t change a practice score afterwards.</p>
      </div>
    </form>
  );
}
