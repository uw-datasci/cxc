"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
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

      {(Object.entries(options) as [T, string][]).map(([option, label]) => {
        const optionId = `${id}-${option}`;
        const checked = value.includes(option);
        return (
          <div key={option} className="flex items-center gap-3.75">
            <Checkbox
              id={optionId}
              checked={checked}
              disabled={disabled}
              onCheckedChange={(state) => toggle(option, state === true)}
              className="size-7 rounded-none border-[2.5px] border-primary bg-card shadow-none [&_svg]:size-5!"
            />
            <Label
              htmlFor={optionId}
              className={cn(
                "text-lg font-normal",
                checked ? "text-foreground" : "text-muted-foreground"
              )}
            >
              {label}
            </Label>
          </div>
        );
      })}

      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
