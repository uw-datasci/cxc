"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { ApplicationStep } from "@/components/portal/ApplicationStep";
import { DraftStatus } from "@/components/portal/DraftStatus";
import { StepNav } from "@/components/portal/StepNav";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ApplicationApiError } from "@/lib/api/applications";
import {
  APPLICATION_QUESTIONS,
  APPLICATION_ROUTES,
  MAX_ANSWER_CHARS,
} from "@/lib/constants/application-form";
import { useStepDraft } from "@/lib/hooks/useStepDraft";
import { cn } from "@/lib/utils";
import { MAX_ANSWER_WORDS, countWords, type QuestionsStep } from "@/types/application";

const FORM_ID = "application-questions-form";

type QuestionKey = keyof QuestionsStep;
type AnswerValues = Record<QuestionKey, string>;

function toValues(questions: QuestionsStep | null): AnswerValues {
  return {
    goals: questions?.goals ?? "",
    project: questions?.project ?? "",
    challenge: questions?.challenge ?? "",
    funFact: questions?.funFact ?? "",
  };
}

function answerError(answer: string): string | null {
  if (answer.trim() === "") return "Answer this question to continue.";
  const words = countWords(answer);
  if (words > MAX_ANSWER_WORDS) {
    return `Shorten your answer to ${MAX_ANSWER_WORDS} words or fewer (it is ${words}).`;
  }
  return null;
}

/**
 * Step 3 of the application: "Your story" (Figma "Step 9" desktop / "Step 6" mobile).
 *
 * Four required questions, each with a live word counter capped at {@link MAX_ANSWER_WORDS}.
 * Answers autosave as a draft while every answer is within the limit (the server rejects
 * longer ones); "Continue" requires all four and moves on to the review.
 */
export function ApplicationQuestionsForm({
  initial,
  returnToReview,
}: {
  initial: QuestionsStep | null;
  returnToReview: boolean;
}) {
  const router = useRouter();
  const [values, setValues] = useState(() => toValues(initial));
  const [errors, setErrors] = useState<Partial<Record<QuestionKey, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const withinLimit = APPLICATION_QUESTIONS.every(
    ({ key }) => countWords(values[key]) <= MAX_ANSWER_WORDS
  );
  const { status, save } = useStepDraft("questions", values, { enabled: withinLimit });

  function update(key: QuestionKey, answer: string) {
    setValues((current) => ({ ...current, [key]: answer }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const invalid: Partial<Record<QuestionKey, string>> = {};
    for (const { key } of APPLICATION_QUESTIONS) {
      const error = answerError(values[key]);
      if (error) invalid[key] = error;
    }
    setErrors(invalid);
    const firstInvalid = Object.keys(invalid)[0];
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    setPending(true);
    setFormError(null);
    try {
      await save();
      router.push(APPLICATION_ROUTES.review);
    } catch (error) {
      setFormError(
        error instanceof ApplicationApiError
          ? error.message
          : "We couldn’t save your answers. Please try again."
      );
      setPending(false);
    }
  }

  return (
    <ApplicationStep
      step={3}
      nav={
        <StepNav
          backHref={returnToReview ? APPLICATION_ROUTES.review : APPLICATION_ROUTES.personal}
          formId={FORM_ID}
          pending={pending}
          continueLabel={pending ? "Saving…" : "Continue"}
        />
      }
    >
      {/* noValidate: per-question messages instead of browser bubbles. */}
      <form id={FORM_ID} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        {APPLICATION_QUESTIONS.map(({ key, prompt }, index) => (
          <QuestionField
            key={key}
            id={key}
            number={index + 1}
            prompt={prompt}
            value={values[key]}
            onChange={(answer) => update(key, answer)}
            error={errors[key]}
            disabled={pending}
          />
        ))}

        <div className="flex flex-col gap-3">
          {formError && (
            <p role="alert" className="text-sm text-destructive">
              {formError}
            </p>
          )}
          <DraftStatus status={status} />
        </div>
      </form>
    </ApplicationStep>
  );
}

/** One question (Figma "Frame 220"): number, BLUE prompt, answer box, and word counter. */
function QuestionField({
  id,
  number,
  prompt,
  value,
  onChange,
  error,
  disabled,
}: {
  id: string;
  number: number;
  prompt: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}) {
  const words = countWords(value);
  const overLimit = words > MAX_ANSWER_WORDS;
  const counterId = `${id}-count`;
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-4">
      <Label htmlFor={id} className="flex flex-col items-start gap-0.5 font-normal">
        <span className="flex items-start gap-0.5 text-2xl text-dark-grey">
          Question {number}
          <span aria-hidden className="text-base font-bold text-primary">
            *
          </span>
          <span className="sr-only">(required)</span>
        </span>
        <span className="text-base font-bold text-primary">{prompt}</span>
      </Label>

      <div className="flex flex-col gap-1">
        <Textarea
          id={id}
          name={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Enter response here..."
          required
          disabled={disabled}
          maxLength={MAX_ANSWER_CHARS}
          aria-invalid={error || overLimit ? true : undefined}
          aria-describedby={error ? `${counterId} ${errorId}` : counterId}
          className={cn(
            "field-sizing-fixed h-42.25 resize-y border-0 border-b-[1.5px] border-muted-foreground bg-background p-4.5 text-base shadow-none md:text-base",
            "focus-visible:border-primary"
          )}
        />
        <p
          id={counterId}
          className={cn(
            "text-right text-sm",
            overLimit ? "text-destructive" : "text-muted-foreground"
          )}
        >
          {words}/{MAX_ANSWER_WORDS} words max.
        </p>
        {error && (
          <p id={errorId} className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
