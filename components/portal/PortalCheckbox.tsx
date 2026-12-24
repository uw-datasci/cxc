"use client";

import type { ReactNode } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type PortalCheckboxProps = {
  id: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  children: ReactNode;
  required?: boolean;
  disabled?: boolean;
  error?: string | null;
  dimUnchecked?: boolean;
  className?: string;
};

/**
 * One checkbox of the application portal: a 28px square with a BLUE outline (Figma step 2)
 * and its label, which may hold links. Used on its own for consents and by
 * {@link PortalCheckboxGroup} for each option. `dimUnchecked` greys an unpicked option's
 * label, as in a list of options; leave it off for text that must stay readable (consents).
 */
export function PortalCheckbox({
  id,
  checked,
  onCheckedChange,
  children,
  required,
  disabled,
  error,
  dimUnchecked,
  className,
}: PortalCheckboxProps) {
  const errorId = `${id}-error`;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-start gap-3.75">
        <Checkbox
          id={id}
          checked={checked}
          disabled={disabled}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onCheckedChange={(state) => onCheckedChange(state === true)}
          className="size-7 rounded-none border-[2.5px] border-primary bg-card shadow-none [&_svg]:size-5!"
        />
        <Label
          htmlFor={id}
          className={cn(
            "block pt-0.5 text-lg leading-snug font-normal [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 [&_a:hover]:text-dark-blue",
            dimUnchecked && !checked ? "text-muted-foreground" : "text-foreground"
          )}
        >
          {children}
          {required && (
            <>
              <span aria-hidden className="ml-1.25 text-base font-bold text-primary">
                *
              </span>
              <span className="sr-only">(required)</span>
            </>
          )}
        </Label>
      </div>
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
