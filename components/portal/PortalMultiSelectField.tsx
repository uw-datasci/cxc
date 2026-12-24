"use client";

import { CaretDownIcon, CheckIcon } from "@phosphor-icons/react";

import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type PortalMultiSelectFieldProps = {
  id: string;
  label: string;
  options: readonly string[];
  value: readonly string[];
  onValueChange: (value: string[]) => void;
  required?: boolean;
  disabled?: boolean;
  error?: string | null;
  className?: string;
};

/**
 * Multi-select dropdown of the application portal (e.g. "Dietary restrictions"): looks like
 * {@link PortalSelectField}, with the label as the placeholder and the picks shown comma
 * separated. Options toggle without closing the menu, so several can be picked in one go.
 */
export function PortalMultiSelectField({
  id,
  label,
  options,
  value,
  onValueChange,
  required,
  disabled,
  error,
  className,
}: PortalMultiSelectFieldProps) {
  const errorId = `${id}-error`;

  function toggle(option: string, checked: boolean) {
    // Keep the listed order regardless of the order options were picked in.
    const next = checked ? [...value, option] : value.filter((picked) => picked !== option);
    onValueChange(options.filter((listed) => next.includes(listed)));
  }

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {/* The visible label is the placeholder; this one names the trigger once a value is set. */}
      <Label htmlFor={id} className="sr-only">
        {label}
        {required ? " (required)" : ""}
      </Label>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          id={id}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          data-placeholder={value.length === 0 ? "" : undefined}
          className={cn(
            "flex h-14 w-full items-center justify-between gap-1.5 border-0 border-b-[1.5px] border-muted-foreground bg-background px-4.5 text-left text-base whitespace-nowrap outline-none",
            "focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive data-placeholder:text-muted-foreground"
          )}
        >
          <span className="block min-w-0 truncate">
            {value.length > 0 ? (
              value.join(", ")
            ) : (
              <span className="flex items-end gap-1.25">
                {label}
                {required && (
                  <span aria-hidden className="font-bold text-primary">
                    *
                  </span>
                )}
              </span>
            )}
          </span>
          <CaretDownIcon
            aria-hidden
            className="pointer-events-none size-5 shrink-0 text-foreground"
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="motion-reduce:animate-none">
          {options.map((option) => {
            const checked = value.includes(option);
            return (
              <DropdownMenuCheckboxItem
                key={option}
                checked={checked}
                onCheckedChange={(next) => toggle(option, next === true)}
                // Stay open so several options can be picked in one go.
                onSelect={(event) => event.preventDefault()}
                // A leading box replaces the default trailing tick.
                className="gap-3 pr-2 text-base [&>[data-slot=dropdown-menu-checkbox-item-indicator]]:hidden"
              >
                {/* Drawn only: the item itself is the menuitemcheckbox and carries aria-checked. */}
                <span
                  aria-hidden
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center border-2 border-primary",
                    checked ? "bg-primary" : "bg-card"
                  )}
                >
                  {checked && (
                    // The item recolours every descendant on focus; the tick stays SMOKE on BLUE.
                    <CheckIcon weight="bold" className="size-3.5 text-primary-foreground!" />
                  )}
                </span>
                {option}
              </DropdownMenuCheckboxItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>

      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
