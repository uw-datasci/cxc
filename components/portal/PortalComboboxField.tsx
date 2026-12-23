"use client";

import { CheckIcon } from "@phosphor-icons/react";
import { Popover as PopoverPrimitive } from "radix-ui";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
} from "react";

import { PortalTextField } from "@/components/portal/PortalTextField";
import { cn } from "@/lib/utils";

type PortalComboboxFieldProps = Omit<
  ComponentProps<typeof PortalTextField>,
  "value" | "onChange" | "list" | "ref"
> & {
  value: string;
  onValueChange: (value: string) => void;
  options: readonly string[];
  featured?: readonly string[];
  pinnedOption?: string;
};

const MAX_MATCHES = 50;

/**
 * Searchable pick-from-list field (e.g. "University"): the input is a {@link PortalTextField},
 * and the list is styled like {@link PortalSelectField}'s menu so both dropdowns look the
 * same. Typing filters `options` (at most {@link MAX_MATCHES} shown); with nothing typed the
 * `featured` options show instead. `pinnedOption` (e.g. "Other") is always the last entry.
 * The value only changes when an entry is picked, and leaving the field restores it. Follows
 * the ARIA combobox pattern: arrows move the highlight, Enter picks it, Escape closes the list.
 */
export function PortalComboboxField({
  value,
  onValueChange,
  options,
  featured = [],
  pinnedOption,
  disabled,
  ...props
}: PortalComboboxFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const [query, setQuery] = useState<string | null>(null);

  const needle = query?.trim().toLowerCase() ?? "";
  const found = useMemo(() => {
    if (!needle) return featured;
    const hits: string[] = [];
    for (const option of options) {
      if (option.toLowerCase().includes(needle)) hits.push(option);
      if (hits.length === MAX_MATCHES) break;
    }
    return hits;
  }, [needle, options, featured]);
  const matches = pinnedOption ? [...found, pinnedOption] : found;
  const expanded = open && !disabled && matches.length > 0;
  const optionId = (index: number) => `${listId}-${index}`;

  useEffect(() => {
    if (expanded && highlighted >= 0) {
      document.getElementById(optionId(highlighted))?.scrollIntoView({ block: "nearest" });
    }
    // optionId only depends on listId, which never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expanded, highlighted]);

  function show() {
    setOpen(true);
    setHighlighted(-1);
  }

  function choose(suggestion: string) {
    onValueChange(suggestion);
    setQuery(null);
    setOpen(false);
    setHighlighted(-1);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (!expanded) return show();
        setHighlighted((index) => Math.min(index + 1, matches.length - 1));
        return;
      case "ArrowUp":
        event.preventDefault();
        if (expanded) setHighlighted((index) => Math.max(index - 1, 0));
        return;
      case "Enter":
        // Without a highlighted suggestion, Enter submits the form as usual.
        if (expanded && highlighted >= 0) {
          event.preventDefault();
          choose(matches[highlighted]);
        }
        return;
      case "Escape":
        if (expanded) {
          event.preventDefault();
          setOpen(false);
        }
        return;
    }
  }

  return (
    <PopoverPrimitive.Root open={expanded} onOpenChange={setOpen}>
      <PopoverPrimitive.Anchor virtualRef={inputRef} />
      <PortalTextField
        {...props}
        ref={inputRef}
        value={query ?? value}
        disabled={disabled}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-activedescendant={expanded && highlighted >= 0 ? optionId(highlighted) : undefined}
        autoComplete="off"
        onChange={(event) => {
          setQuery(event.target.value);
          show();
        }}
        onFocus={show}
        onClick={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          setQuery(null);
        }}
        onKeyDown={onKeyDown}
      />
      <PopoverPrimitive.Portal>
        {/* Same surface and motion as SelectContent (position="popper"). */}
        <PopoverPrimitive.Content
          side="bottom"
          align="start"
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => {
            if (event.target === inputRef.current) event.preventDefault();
          }}
          className={cn(
            "relative z-50 max-h-(--radix-popover-content-available-height) w-(--radix-popover-trigger-width) min-w-36 origin-(--radix-popover-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border border-border bg-popover text-popover-foreground duration-100 data-[side=bottom]:translate-y-1 data-[side=bottom]:slide-in-from-top-2 data-[side=top]:-translate-y-1 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            "motion-reduce:animate-none"
          )}
        >
          <div id={listId} role="listbox" aria-label={props.label}>
            {matches.map((suggestion, index) => {
              const selected = suggestion === value;
              return (
                <div
                  key={suggestion}
                  id={optionId(index)}
                  role="option"
                  aria-selected={selected}
                  data-highlighted={index === highlighted ? "" : undefined}
                  // Keep focus in the input so the list doesn't close before the click lands.
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseMove={() => setHighlighted(index)}
                  onClick={() => choose(suggestion)}
                  className="relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-base outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                >
                  <span className="pointer-events-none absolute right-2 flex size-4 items-center justify-center">
                    {selected && <CheckIcon className="pointer-events-none size-4" />}
                  </span>
                  {suggestion}
                </div>
              );
            })}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
