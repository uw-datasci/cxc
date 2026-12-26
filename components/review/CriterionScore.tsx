"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { SCORES, type RubricCriterion, type Score } from "@/types/review";

type CriterionScoreProps = {
  criterion: RubricCriterion;
  value: Score | undefined;
  automatic: boolean;
  disabled?: boolean;
  onChange: (score: Score) => void;
};

const DESCRIBED_LEVELS = [1, 3, 5] as const;

/** Five buttons with the criterion's level descriptions under them. */
export function CriterionScore({
  criterion,
  value,
  automatic,
  disabled = false,
  onChange,
}: CriterionScoreProps) {
  return (
    <div className="flex flex-col gap-4">
      <ToggleGroup
        type="single"
        variant="outline"
        size="lg"
        spacing={0}
        aria-label={`${criterion.label}, 1 to 5`}
        value={value ? String(value) : ""}
        disabled={disabled || automatic}
        onValueChange={(next) => {
          if (next) onChange(Number(next) as Score);
        }}
        className="w-full"
      >
        {SCORES.map((score) => (
          <ToggleGroupItem
            key={score}
            value={String(score)}
            aria-label={`${score} out of 5`}
            className="flex-1 bg-background text-base data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
          >
            {score}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      {automatic ? (
        <p className="font-mono text-sm">There&apos;s nothing to read here, so it scores 1.</p>
      ) : (
        <dl className="flex flex-col gap-2 font-mono text-xs leading-relaxed">
          {DESCRIBED_LEVELS.map((level) => (
            <div
              key={level}
              className={cn(
                "flex gap-3 border-l-2 pl-3",
                value === level ? "border-primary" : "border-border"
              )}
            >
              <dt className="font-bold">{level}</dt>
              <dd>{criterion.levels[level]}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
