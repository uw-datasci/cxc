"use client";

import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

/** Opens a resume in a new tab, asking for its short-lived link only when clicked. */
export function ResumeButton({ getUrl }: { getUrl: () => Promise<string> }) {
  const [error, setError] = useState<string | null>(null);

  async function handleOpen() {
    setError(null);
    // Opened before the request, or the browser blocks it as a pop-up.
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    try {
      const url = await getUrl();
      if (tab) tab.location.href = url;
      else window.location.assign(url);
    } catch (failure) {
      tab?.close();
      setError(failure instanceof Error ? failure.message : "The resume couldn't be opened.");
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button variant="outline" onClick={handleOpen}>
        Open resume
        <ArrowSquareOutIcon aria-hidden />
      </Button>
      {error ? (
        <p role="alert" className="font-mono text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
