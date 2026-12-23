"use client";

import { PortalCheckbox } from "@/components/portal/PortalCheckbox";
import { cn } from "@/lib/utils";

type PortalCheckboxGroupProps<T extends string> = {
  id: string;
  legend: string;
  /** Option values with their visible labels, in display order. */
  options: Readonly<Record<T, string>>;
  value: readonly T[];
  onValueChange: (value: T[]) => void;
  required?: boolean;
  disabled?: boolean;
  error?: string | null;
  className?: string;
};

/**
 * Multi-select checkbox list of the application portal (Figma step 2 "Prior hackathon
 * experience" / "Your strongest skills"): 28px squares with a BLUE outline, one per row.
 */
export function PortalCheckboxGroup<T extends string>({
  id,
  legend,
  options,
  value,
  onValueChange,
  required,
  disabled,
  error,
  className,
}: PortalCheckboxGroupProps<T>) {
  const errorId = `${id}-error`;

  function toggle(option: T, checked: boolean) {
    onValueChange(
      checked ? [...value, option] : value.filter((selected) => selected !== option)
    );
  }

  return (
    <fieldset
      id={id}
      tabIndex={-1}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
      className={cn("flex min-w-0 flex-col gap-4 outline-none", className)}
    >
      <legend className="mb-4 flex gap-1.25 text-header-small text-dark-grey">
        {legend}
        {required && (
          <>
            <span aria-hidden className="text-base font-bold text-primary">
              *
            </span>
            <span className="sr-only">(required)</span>
          </>
        )}
      </legend>

      {(Object.entries(options) as [T, string][]).map(([option, label]) => (
        <PortalCheckbox
          key={option}
          id={`${id}-${option}`}
          checked={value.includes(option)}
          disabled={disabled}
          dimUnchecked
          onCheckedChange={(checked) => toggle(option, checked)}
        >
          {label}
        </PortalCheckbox>
      ))}

      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
