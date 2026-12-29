"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { ApplicationStep } from "@/components/portal/ApplicationStep";
import { DraftStatus } from "@/components/portal/DraftStatus";
import { StepNav } from "@/components/portal/StepNav";
import { Input } from "@/components/ui/input";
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
import {
  ANSWER_CHARACTER_LIMITS,
  countCharacters,
  type QuestionsStep,
} from "@/types/application";

const FORM_ID = "application-questions-form";

type QuestionKey = keyof QuestionsStep;
type AnswerValues = Record<QuestionKey, string>;

function toValues(questions: QuestionsStep | null): AnswerValues {
  return {
    project: questions?.project ?? "",
    aiHallucination: questions?.aiHallucination ?? "",
    prompt: questions?.prompt ?? "",
    cxcName: questions?.cxcName ?? "",
  };
}

function answerError(key: QuestionKey, answer: string): string | null {
  if (answer.trim() === "") return "Answer this question to continue.";
  const limit = ANSWER_CHARACTER_LIMITS[key];
  const characters = countCharacters(answer);
  if (characters > limit) {
    return `Shorten your answer to ${limit} characters or fewer (it is ${characters}).`;
  }
  return null;
}

/**
 * Step 2 of the application: "Your story" (Figma "Step 9" desktop / "Step 6" mobile).
 *
 * Four required questions, each with a live character counter against its limit in
 * {@link ANSWER_CHARACTER_LIMITS}. Answers autosave as a draft while every answer is within
 * its limit (the server rejects longer ones); "Continue" requires all four, each within its
 * limit, and moves on to the review.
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
    ({ key }) => countCharacters(values[key]) <= ANSWER_CHARACTER_LIMITS[key]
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
      const error = answerError(key, values[key]);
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
      step={2}
      nav={
        <StepNav
          backHref={returnToReview ? APPLICATION_ROUTES.review : APPLICATION_ROUTES.personal}
          formId={FORM_ID}
          pending={pending}
          pendingLabel="Saving"
        />
      }
    >
      {/* noValidate: per-question messages instead of browser bubbles. */}
      <form id={FORM_ID} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        {APPLICATION_QUESTIONS.map(({ key, prompt, multiline }, index) => (
          <QuestionField
            key={key}
            id={key}
            number={index + 1}
            prompt={prompt}
            limit={ANSWER_CHARACTER_LIMITS[key]}
            multiline={multiline}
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

/**
 * One question (Figma "Frame 220"): number, BLUE prompt, answer box (a one-line field when
 * not `multiline`), and a character counter at its bottom right that turns red over `limit`.
 */
function QuestionField({
  id,
  number,
  prompt,
  limit,
  multiline,
  value,
  onChange,
  error,
  disabled,
}: {
  id: string;
  number: number;
  prompt: string;
  limit: number;
  multiline: boolean;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}) {
  const characters = countCharacters(value);
  const overLimit = characters > limit;
  const counterId = `${id}-count`;
  const errorId = `${id}-error`;
  // `maxLength` is a hard cap far above every limit, so going over shows in the counter.
  const answerProps = {
    id,
    name: id,
    value,
    placeholder: "Enter response here...",
    required: true,
    disabled,
    maxLength: MAX_ANSWER_CHARS,
    "aria-invalid": error || overLimit ? true : undefined,
    "aria-describedby": error ? `${counterId} ${errorId}` : counterId,
  };
  const fieldClassName = cn(
    "border-0 border-b-[1.5px] border-muted-foreground bg-background text-base shadow-none md:text-base",
    "focus-visible:border-primary"
  );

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
        {multiline ? (
          <Textarea
            {...answerProps}
            onChange={(event) => onChange(event.target.value)}
            className={cn("field-sizing-fixed h-42.25 resize-y p-4.5", fieldClassName)}
          />
        ) : (
          <Input
            {...answerProps}
            onChange={(event) => onChange(event.target.value)}
            autoComplete="off"
            className={cn("h-14 px-4.5", fieldClassName)}
          />
        )}
        <p
          id={counterId}
          className={cn(
            "text-right text-sm",
            overLimit ? "text-destructive" : "text-muted-foreground"
          )}
        >
          {characters}/{limit} characters
          {overLimit && <span className="sr-only"> (over the limit)</span>}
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
