"use client";

import { ListIcon } from "@phosphor-icons/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

import { StaffNav } from "./StaffNav";

type StaffMobileNavProps = React.ComponentProps<typeof StaffNav> & { footer: React.ReactNode };

/** Below `lg`, the sidebar's nav and footer in a left-hand sheet. */
export function StaffMobileNav({ groups, footer }: StaffMobileNavProps) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button aria-label="Open staff navigation" size="icon" variant="ghost">
          <ListIcon aria-hidden className="size-6" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        aria-describedby={undefined}
        className="gap-6 overflow-y-auto bg-card p-4 pt-14"
      >
        <SheetTitle className="sr-only">Staff portal navigation</SheetTitle>
        <StaffNav groups={groups} onNavigate={() => setOpen(false)} />
        {footer}
      </SheetContent>
    </Sheet>
  );
}
