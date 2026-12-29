import Image from "next/image";

import { DeadlineLabel } from "@/components/portal/DeadlineLabel";
import { PortalArtwork } from "@/components/portal/PortalArtwork";
import { PortalBrand } from "@/components/portal/PortalBrand";
import { cn } from "@/lib/utils";

type PortalSidePanelProps = {
  wordmark?: boolean;
  homeLink?: boolean;
  deadline?: boolean;
  className?: string;
};

/**
 *
 * The welcome screens show a large CxC logo in the content column, so they hide the
 * panel's small wordmark with `wordmark={false}`. With `homeLink`, the corner shows the
 * {@link PortalBrand} lockup, whose CxC wordmark links home, in place of the lone DSC logo.
 *
 * Everything but that link and the deadline is decorative, so `aria-hidden` sits on the pieces rather than
 * on the whole panel (a link inside an `aria-hidden` subtree is unreachable for screen readers).
 */
export function PortalSidePanel({
  wordmark = true,
  homeLink = false,
  deadline = true,
  className,
}: PortalSidePanelProps) {
  return (
    <aside className={cn("sticky top-0 h-dvh w-[463px] shrink-0 overflow-hidden", className)}>
      {homeLink ? (
        <PortalBrand size="lg" className="absolute top-6.25 left-6.25 z-10" />
      ) : (
        <Image
          src="/home/dsc-logo.svg"
          alt=""
          aria-hidden
          width={55}
          height={52}
          className="absolute top-6.25 left-6.25"
        />
      )}
      {wordmark && (
        <Image
          src="/portal/cxc-wordmark.svg"
          alt=""
          aria-hidden
          width={154}
          height={44}
          className="absolute top-[29px] left-[285px]"
        />
      )}

      <PortalArtwork />
      {deadline && <DeadlineLabel className="absolute top-27 left-6.25 py-1 pr-3" />}
    </aside>
  );
}
