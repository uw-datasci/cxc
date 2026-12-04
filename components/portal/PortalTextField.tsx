import type { ComponentProps, ReactNode } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type PortalTextFieldProps = Omit<ComponentProps<typeof Input>, "id" | "placeholder"> & {
  id: string;
  label: string;
  /** Inline error under the field; also marks the input `aria-invalid`. */
  error?: string | null;
  /** Classes for the wrapper (grid placement, width). */
  className?: string;
  inputClassName?: string;
  /** Decorative icon at the start of the field (e.g. a search glyph); 18px, MID GREY. */
  startIcon?: ReactNode;
};

/**
 * Text field of the application portal (Figma "Frame 258"/"Frame 259"): a GREY fill with a
 * MID GREY bottom rule, 56px tall, and its label sitting inside the field like a
 * placeholder. The label is a real `<label>`; once the field has a value it stays in the
 * accessibility tree but is hidden visually. Required fields get a BLUE asterisk.
 */
export function PortalTextField({
  id,
  label,
  error,
  required,
  className,
  inputClassName,
  startIcon,
  ...props
}: PortalTextFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="relative">
        {startIcon && (
          <span
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-4.5 flex size-4.5 -translate-y-1/2 items-center justify-center text-muted-foreground [&_svg]:size-4.5"
          >
            {startIcon}
          </span>
        )}
        <Input
          id={id}
          name={id}
          required={required}
          /* A blank placeholder makes `:placeholder-shown` track "is empty" for the label. */
          placeholder=" "
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            "peer h-14 border-0 border-b-[1.5px] border-muted-foreground bg-background px-4.5 text-base shadow-none md:text-base",
            "focus-visible:border-primary",
            startIcon && "pl-10.75",
            inputClassName
          )}
          {...props}
        />
        <Label
          htmlFor={id}
          className={cn(
            "pointer-events-none absolute top-1/2 left-4.5 -translate-y-1/2 gap-1.25 text-base font-normal text-muted-foreground peer-not-placeholder-shown:sr-only",
            startIcon && "left-10.75"
          )}
        >
          {label}
          {required && (
            <span aria-hidden className="font-bold text-primary">
              *
            </span>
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
