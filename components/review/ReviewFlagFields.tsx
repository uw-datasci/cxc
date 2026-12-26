"use client";

import { useId } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { reviewRubric } from "@/config/review-rubric";
import {
  CONCERN_KIND_LABELS,
  MAX_CHAMPION_NOTE,
  MAX_CONCERN_NOTE,
} from "@/lib/constants/review";
import { CONCERN_KINDS, type ConcernKind, type ReviewFlags } from "@/types/review";

type ReviewFlagFieldsProps = {
  flags: ReviewFlags;
  onChange: (flags: ReviewFlags) => void;
};

/** Champion and Concern. Each one shows only while it is switched on in the rubric. */
export function ReviewFlagFields({ flags, onChange }: ReviewFlagFieldsProps) {
  const id = useId();
  const { championNote, concern } = flags;

  return (
    <div className="flex flex-col divide-y divide-border border border-border bg-card">
      {reviewRubric.flags.champion ? (
        <div className="flex flex-col gap-3 p-5">
          <FlagToggle
            id={`${id}-champion`}
            label="Champion"
            help="You'd really want this person at CxC. It doesn't change the score."
            checked={championNote !== null}
            onChange={(checked) => onChange({ ...flags, championNote: checked ? "" : null })}
          />
          {championNote !== null ? (
            <Input
              aria-label="Why you'd champion them"
              placeholder="Why, in one line"
              maxLength={MAX_CHAMPION_NOTE}
              value={championNote}
              onChange={(event) => onChange({ ...flags, championNote: event.target.value })}
            />
          ) : null}
        </div>
      ) : null}

      {reviewRubric.flags.concern ? (
        <div className="flex flex-col gap-3 p-5">
          <FlagToggle
            id={`${id}-concern`}
            label="Concern"
            help="Something an organizer should look at. They can't get an offer until it's cleared."
            checked={concern !== null}
            onChange={(checked) =>
              onChange({ ...flags, concern: checked ? { kind: "ai_written", note: "" } : null })
            }
          />
          {concern ? (
            <>
              <Select
                value={concern.kind}
                onValueChange={(kind) =>
                  onChange({ ...flags, concern: { ...concern, kind: kind as ConcernKind } })
                }
              >
                <SelectTrigger
                  aria-label="Type of concern"
                  className="w-full font-mono sm:w-72"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CONCERN_KINDS.map((kind) => (
                    <SelectItem key={kind} value={kind} className="font-mono">
                      {CONCERN_KIND_LABELS[kind]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Textarea
                aria-label="What you noticed"
                placeholder="What you noticed"
                maxLength={MAX_CONCERN_NOTE}
                value={concern.note}
                onChange={(event) =>
                  onChange({ ...flags, concern: { ...concern, note: event.target.value } })
                }
              />
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

type FlagToggleProps = {
  id: string;
  label: string;
  help: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

function FlagToggle({ id, label, help, checked, onChange }: FlagToggleProps) {
  return (
    <div className="flex items-start gap-3">
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(next) => onChange(next === true)}
        aria-describedby={`${id}-help`}
        className="mt-0.5"
      />
      <div className="flex flex-col gap-1">
        <Label htmlFor={id} className="font-mono text-sm tracking-widest uppercase">
          {label}
        </Label>
        <p id={`${id}-help`} className="font-mono text-xs leading-relaxed">
          {help}
        </p>
      </div>
    </div>
  );
}
