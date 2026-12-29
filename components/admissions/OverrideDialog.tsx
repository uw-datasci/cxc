"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { setOverride } from "@/lib/api/admissions";
import { MAX_OVERRIDE_REASON } from "@/lib/constants/admissions";
import type { OverrideAction } from "@/types/admissions";

const COPY: Record<OverrideAction, { verb: string; effect: string }> = {
  include: {
    verb: "Include",
    effect: "If the round is full, the last person in it drops out to make room.",
  },
  exclude: {
    verb: "Exclude",
    effect: "They won't be in this round, and the next person takes their place.",
  },
};

type OverrideDialogProps = {
  roundId: string;
  applicationId: string;
  name: string;
  action: OverrideAction;
};

/** Includes or excludes someone, with the reason it needs. */
export function OverrideDialog({ roundId, applicationId, name, action }: OverrideDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { verb, effect } = COPY[action];

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await setOverride(roundId, applicationId, { action, reason });
      setOpen(false);
      setReason("");
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Something went wrong.");
    }
    setPending(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" aria-label={`${verb} ${name}`}>
          {verb}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <DialogHeader className="pr-8">
            <DialogTitle className="text-header-small font-bold">
              {verb} {name}?
            </DialogTitle>
            <DialogDescription className="font-mono text-foreground">
              {effect}
            </DialogDescription>
          </DialogHeader>
          <Textarea
            aria-label="Reason"
            placeholder="Why? Other organizers can read this."
            required
            maxLength={MAX_OVERRIDE_REASON}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
          {error ? (
            <p role="alert" className="font-mono text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending || !reason.trim()}>
              {verb}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
