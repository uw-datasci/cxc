import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

/**
 * CxC | UW DSC lockup for the portal's top-left corner (Figma "CxC / Wordmark", DSC lockup,
 * with the marks swapped): the grey CxC wordmark links home, then a hairline rule, then the
 * DSC logo. `size="lg"` is the desktop side panel, `size="sm"` the mobile header.
 */
export function PortalBrand({
  size,
  className,
}: Readonly<{ size: "sm" | "lg"; className?: string }>) {
  const large = size === "lg";

  return (
    <div className={cn("flex items-center gap-4", className)}>
      <Link
        href="/"
        aria-label="CxC home"
        className="outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Image
          src="/portal/cxc-wordmark.svg"
          alt=""
          width={154}
          height={44}
          className={large ? "h-11 w-38.5" : "h-8 w-28"}
        />
      </Link>
      <span aria-hidden className={cn("w-px bg-border", large ? "h-11" : "h-8")} />
      <Image
        src="/home/dsc-logo.svg"
        alt="UW Data Science Club"
        width={55}
        height={52}
        className={large ? "h-13 w-auto" : "h-10.25 w-auto"}
      />
    </div>
  );
}
