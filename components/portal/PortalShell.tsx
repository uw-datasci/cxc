import Image from "next/image";
import type { ReactNode } from "react";

import { DeadlineLabel } from "@/components/portal/DeadlineLabel";
import { PortalBrand } from "@/components/portal/PortalBrand";
import { PortalSidePanel } from "@/components/portal/PortalSidePanel";
import { cn } from "@/lib/utils";

/**
 * Shared frame of every application-portal screen (Figma: CxC W27 "Lighter bg revised").
 *
 * - Desktop (`lg`+): the graphics panel stays pinned on the left while the right column
 *   scrolls; a GRID GREY rule separates them.
 * - Mobile: no graphics panel; the logos sit in a header above the content.
 *
 * The right column is a full-height flex column, so a pinned {@link StepNav} at the end of
 * `children` sits at the bottom of short pages and stays on screen on long ones.
 *
 * Pass `wordmark={false}` on screens that show their own large CxC logo (the welcome
 * screens); the side panel and mobile header then show only the DSC logo.
 *
 * Pass `homeLink` to put the CxC | DSC lockup ({@link PortalBrand}) in the top-left
 * corner, with the CxC wordmark linking back to the home page.
 *
 * The application deadline shows in the side panel, or under the mobile header, wherever a
 * {@link DeadlineProvider} supplies one. Pass `deadline={false}` where it no longer matters.
 */
export function PortalShell({
  children,
  wordmark = true,
  homeLink = false,
  deadline = true,
  className,
}: {
  children: ReactNode;
  wordmark?: boolean;
  homeLink?: boolean;
  deadline?: boolean;
  className?: string;
}) {
  return (
    <div className="min-h-dvh bg-card text-foreground lg:flex">
      <PortalSidePanel
        wordmark={wordmark}
        homeLink={homeLink}
        deadline={deadline}
        className="hidden lg:block"
      />
      <div
        className={cn(
          "flex min-h-dvh min-w-0 flex-1 flex-col lg:border-l lg:border-border",
          className
        )}
      >
        <PortalMobileHeader wordmark={wordmark} homeLink={homeLink} className="lg:hidden" />
        {deadline && (
          <DeadlineLabel className="mt-6 border-y border-border px-6.25 py-3 lg:hidden" />
        )}
        {children}
      </div>
    </div>
  );
}

/** Mobile logo header (Figma "Frame 236"): DSC logo on the left, CxC wordmark centred. */
function PortalMobileHeader({
  wordmark,
  homeLink,
  className,
}: {
  wordmark: boolean;
  homeLink: boolean;
  className?: string;
}) {
  return (
    <header className={cn("relative h-[87px] shrink-0", className)}>
      {homeLink ? (
        <PortalBrand size="sm" className="absolute top-6.25 left-6.25" />
      ) : (
        <Image
          src="/home/dsc-logo.svg"
          alt="UW Data Science Club"
          width={43}
          height={41}
          className="absolute top-6.25 left-6.25"
        />
      )}
      {wordmark && (
        <Image
          src="/portal/cxc-wordmark.svg"
          alt="CxC"
          width={144}
          height={41}
          className="absolute top-[46px] left-1/2 h-[41px] w-[143.5px] -translate-x-1/2"
        />
      )}
    </header>
  );
}
