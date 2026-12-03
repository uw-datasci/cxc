import { notFound } from "next/navigation";

import { PortalShell } from "@/components/portal/PortalShell";
import { siteConfig } from "@/config/site";

/**
 * Auth pages share the application-portal frame: the pinned graphics panel on desktop and
 * the logo header on mobile. Each page renders its own `<main>` (and, for Step 1, the
 * pinned step nav) as the shell's right column.
 */
export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Pre-launch lockdown backstop; proxy.ts already redirects these routes.
  if (siteConfig.comingSoon) notFound();

  return <PortalShell>{children}</PortalShell>;
}
