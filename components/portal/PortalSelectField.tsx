"use client";

import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type PortalSelectFieldProps = {
  id: string;
  label: string;
  options: readonly string[];
  /** The chosen option, or `""` for none. */
  value: string;
  onValueChange: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  /** Inline error under the field; also marks the trigger `aria-invalid`. */
  error?: string | null;
  /** Classes for the wrapper (grid placement, width). */
  className?: string;
};

/**
 * Dropdown of the application portal (Figma step 2 "Year", "Gender", …): the same GREY fill
 * and MID GREY bottom rule as {@link PortalTextField}, with the label shown as the
 * placeholder until an option is chosen and a caret on the right.
 */
export function PortalSelectField({
  id,
  label,
  options,
  value,
  onValueChange,
  required,
  disabled,
  error,
  className,
}: PortalSelectFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {/* The visible label is the placeholder; this one names the trigger once a value is set. */}
      <Label htmlFor={id} className="sr-only">
        {label}
        {required ? " (required)" : ""}
      </Label>
      <Select value={value} onValueChange={onValueChange} disabled={disabled}>
        <SelectTrigger
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            "w-full border-0 border-b-[1.5px] border-muted-foreground bg-background px-4.5 text-base shadow-none data-[size=default]:h-14",
            "focus-visible:border-primary data-placeholder:text-muted-foreground",
            "[&>svg]:size-5 [&>svg]:text-foreground",
            // Long options (Level of study) end in an ellipsis instead of pushing out the chevron.
            "*:data-[slot=select-value]:block *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:truncate"
          )}
        >
          <SelectValue
            placeholder={
              <span className="flex items-end gap-1.25">
                {label}
                {required && (
                  <span aria-hidden className="font-bold text-primary">
                    *
                  </span>
                )}
              </span>
            }
          />
        </SelectTrigger>
        <SelectContent position="popper" className="w-(--radix-select-trigger-width)">
          {options.map((option) => (
            <SelectItem key={option} value={option} className="text-base">
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
