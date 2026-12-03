"use client";

import { useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type OtpInputProps = {
  /** Name of the hidden input that carries the joined code in the form's `FormData`. */
  name: string;
  /** Number of digits; the emailed codes are 6. */
  length?: number;
  /** `id` of the element that labels the group. */
  labelledBy: string;
  /** `id` of an error message to announce with the group. */
  describedBy?: string;
  invalid?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  className?: string;
};

/**
 * One box per digit of an emailed code (Figma "Frame 230"), feeding a single hidden input,
 * so the surrounding form reads the code with `FormData.get(name)` like a plain text input.
 *
 * - Typing a digit fills the box and moves to the next; Backspace on an empty box moves
 *   back; arrow keys move between boxes.
 * - Pasting, or the browser's one-time-code autofill, spreads the digits across the boxes.
 */
export function OtpInput({
  name,
  length = 6,
  labelledBy,
  describedBy,
  invalid,
  disabled,
  autoFocus,
  className,
}: OtpInputProps) {
  const [digits, setDigits] = useState<string[]>(() => Array(length).fill(""));
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  function focusBox(index: number) {
    inputs.current[Math.max(0, Math.min(index, length - 1))]?.focus();
  }

  function onChange(index: number, raw: string) {
    const typed = raw.replace(/\D/g, "");

    if (typed.length <= 1) {
      setDigits((current) => current.with(index, typed));
      if (typed) focusBox(index + 1);
      return;
    }

    // Several digits at once: a paste or autofill. Fill from this box onwards.
    const spread = typed.slice(0, length - index).split("");
    setDigits((current) => current.map((digit, i) => spread[i - index] ?? digit));
    focusBox(index + spread.length);
  }

  function onKeyDown(index: number, event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      event.preventDefault();
      setDigits((current) => current.with(index - 1, ""));
      focusBox(index - 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusBox(index - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      focusBox(index + 1);
    }
  }

  return (
    <div
      role="group"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      className={cn("flex gap-2 sm:max-w-122.25 sm:justify-between sm:gap-0", className)}
    >
      <input type="hidden" name={name} value={digits.join("")} />
      {digits.map((digit, index) => (
        <Input
          key={index}
          ref={(element) => {
            inputs.current[index] = element;
          }}
          value={digit}
          onChange={(event) => onChange(index, event.target.value)}
          onKeyDown={(event) => onKeyDown(index, event)}
          // Selecting on focus makes typing over a filled box replace its digit.
          onFocus={(event) => event.target.select()}
          aria-label={`Digit ${index + 1} of ${length}`}
          aria-invalid={invalid || undefined}
          /* one-time-code lets iOS and Android offer the emailed code inline. */
          autoComplete={index === 0 ? "one-time-code" : "off"}
          inputMode="numeric"
          pattern="[0-9]*"
          placeholder="X"
          disabled={disabled}
          autoFocus={autoFocus && index === 0}
          className="h-16.5 min-w-0 flex-1 border-0 border-b-[1.75px] border-muted-foreground bg-background px-0 text-center text-lg shadow-none focus-visible:border-primary sm:w-13.5 sm:flex-none md:text-lg"
        />
      ))}
    </div>
  );
}
