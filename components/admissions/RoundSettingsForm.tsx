"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { createRound, updateRound } from "@/lib/api/admissions";
import { MAX_ROUND_SIZE, roundPath, SCORE_MODE_LABELS } from "@/lib/constants/admissions";
import { toDateInput } from "@/lib/utils/date";
import { SCORE_MODES, type OfferRound, type ScoreMode } from "@/types/admissions";

/** Creates a draft round, or edits `round`. Superadmins only. */
export function RoundSettingsForm({ round }: { round?: OfferRound }) {
  const router = useRouter();
  const id = useId();
  const saved = {
    size: round ? String(round.size) : "",
    rsvpDate: round?.rsvpBy ? toDateInput(round.rsvpBy) : "",
    scoreMode: round?.scoreMode ?? "adjusted",
  };
  const [size, setSize] = useState(saved.size);
  const [rsvpDate, setRsvpDate] = useState(saved.rsvpDate);
  const [scoreMode, setScoreMode] = useState<ScoreMode>(saved.scoreMode);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const unchanged =
    size === saved.size && rsvpDate === saved.rsvpDate && scoreMode === saved.scoreMode;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const settings = { size: Number(size), rsvpDate: rsvpDate || null, scoreMode };
    try {
      if (round) {
        await updateRound(round.id, settings);
        router.refresh();
      } else {
        router.push(roundPath(await createRound(settings)));
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Something went wrong.");
    }
    setPending(false);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-start gap-x-8 gap-y-5">
        <Field id={`${id}-size`} label="Offers to send">
          <Input
            id={`${id}-size`}
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_ROUND_SIZE}
            step={1}
            required
            value={size}
            onChange={(event) => setSize(event.target.value)}
            className="w-32 bg-background"
          />
        </Field>
        <Field
          id={`${id}-rsvp`}
          label="RSVP by"
          hint="Closes at 11:59 PM Toronto time. You can set it later."
        >
          <Input
            id={`${id}-rsvp`}
            type="date"
            value={rsvpDate}
            onChange={(event) => setRsvpDate(event.target.value)}
            aria-describedby={`${id}-rsvp-hint`}
            className="w-44 bg-background"
          />
        </Field>
        <div className="flex flex-col gap-2">
          <Label asChild className="font-mono text-xs font-normal tracking-widest uppercase">
            <span id={`${id}-mode`}>Rank by</span>
          </Label>
          <ToggleGroup
            type="single"
            variant="outline"
            spacing={0}
            aria-labelledby={`${id}-mode`}
            value={scoreMode}
            onValueChange={(next) => {
              if (next) setScoreMode(next as ScoreMode);
            }}
          >
            {SCORE_MODES.map((mode) => (
              <ToggleGroupItem
                key={mode}
                value={mode}
                className="bg-background px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              >
                {SCORE_MODE_LABELS[mode]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      </div>
      {error ? (
        <p role="alert" className="font-mono text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending || unchanged || !size} className="self-start">
        {round ? "Save changes" : "Create draft round"}
      </Button>
    </form>
  );
}

type FieldProps = { id: string; label: string; hint?: string; children: React.ReactNode };

function Field({ id, label, hint, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="font-mono text-xs font-normal tracking-widest uppercase">
        {label}
      </Label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="max-w-56 font-mono text-xs leading-relaxed">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
