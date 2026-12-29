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
import { deleteRound } from "@/lib/api/admissions";
import { ADMISSIONS_HOME } from "@/lib/constants/admissions";

export function DeleteRoundButton({ roundId, number }: { roundId: string; number: number }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setPending(true);
    setError(null);
    try {
      await deleteRound(roundId);
      router.push(ADMISSIONS_HOME);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Something went wrong.");
      setPending(false);
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="destructive">Delete draft</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader className="pr-8">
          <DialogTitle className="text-header-small font-bold">
            Delete offer round {number}?
          </DialogTitle>
          <DialogDescription className="font-mono text-foreground">
            Its settings and everyone you included or excluded are deleted. This can&apos;t be
            undone. Applications and reviews aren&apos;t affected.
          </DialogDescription>
        </DialogHeader>
        {error ? (
          <p role="alert" className="font-mono text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button variant="destructive" disabled={pending} onClick={handleDelete}>
            Delete draft
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
