"use client";

import { createContext, Fragment, use, useEffect, useRef, useState } from "react";

import { Sheet, SheetContent } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type RowDrawerValue = {
  openId: string | null;
  openRow: (id: string, panel: React.ReactNode, trigger: HTMLElement | null) => void;
};

const RowDrawerContext = createContext<RowDrawerValue | null>(null);

/** One drawer for every `DrawerRow` inside it. The page stays usable, so rows can be switched. */
export function RowDrawer({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  // Kept after closing, so the drawer isn't empty while it slides out.
  const [row, setRow] = useState<{ id: string; panel: React.ReactNode } | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  function openRow(id: string, panel: React.ReactNode, trigger: HTMLElement | null) {
    triggerRef.current = trigger;
    setRow({ id, panel });
    setOpen(true);
  }

  return (
    <RowDrawerContext value={{ openId: open && row ? row.id : null, openRow }}>
      {children}
      <Sheet modal={false} open={open} onOpenChange={setOpen}>
        {row ? (
          <SheetContent
            onInteractOutside={(event) => event.preventDefault()}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              triggerRef.current?.focus({ preventScroll: true });
            }}
            className="gap-0 data-[side=right]:w-full data-[side=right]:sm:w-1/2 data-[side=right]:sm:max-w-2xl"
          >
            <Fragment key={row.id}>{row.panel}</Fragment>
          </SheetContent>
        ) : null}
      </Sheet>
    </RowDrawerContext>
  );
}

type DrawerRowProps = {
  id: string;
  panel: React.ReactNode;
  children: React.ReactNode;
};

/**
 * A table row that shows `panel` in the drawer around it. One cell needs a button marked
 * `data-row-trigger`, so the keyboard can open it too. The panel needs a `SheetTitle`.
 */
export function DrawerRow({ id, panel, children }: DrawerRowProps) {
  const drawer = use(RowDrawerContext);
  if (!drawer) throw new Error("DrawerRow needs a RowDrawer above it.");
  const { openId, openRow } = drawer;
  const isOpen = openId === id;

  function handleClick({ currentTarget, target }: React.MouseEvent<HTMLTableRowElement>) {
    // Clicks in a dialog opened from the row bubble here through React, but aren't in its DOM.
    if (!(target instanceof Element) || !currentTarget.contains(target)) return;
    if (target.closest("a, button:not([data-row-trigger])")) return;
    openRow(id, panel, currentTarget.querySelector<HTMLElement>("[data-row-trigger]"));
  }

  return (
    <tr
      onClick={handleClick}
      aria-current={isOpen ? "true" : undefined}
      className={cn("cursor-pointer hover:bg-accent", isOpen && "bg-accent")}
    >
      {children}
    </tr>
  );
}

type DrawerBodyProps<T> = {
  id: string;
  load: (id: string) => Promise<T>;
  errorText: string;
  children: (loaded: T) => React.ReactNode;
};

/** The scrolling part of a panel, which loads when it opens. `load` must not change. */
export function DrawerBody<T>({ id, load, errorText, children }: DrawerBodyProps<T>) {
  const [loaded, setLoaded] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let ignore = false;
    load(id).then(
      (result) => {
        if (!ignore) setLoaded(result);
      },
      () => {
        if (!ignore) setFailed(true);
      }
    );
    return () => {
      ignore = true;
    };
  }, [id, load]);

  return (
    <div className="flex flex-1 flex-col gap-6 overflow-y-auto overscroll-contain p-6">
      {failed ? (
        <p role="alert" className="font-mono text-sm text-destructive">
          {errorText}
        </p>
      ) : loaded ? (
        children(loaded)
      ) : (
        <p role="status" className="font-mono text-sm">
          Loading…
        </p>
      )}
    </div>
  );
}
