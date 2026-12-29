import { connection } from "next/server";

import { DeadlineProvider } from "@/components/portal/DeadlineProvider";
import { PortalShell } from "@/components/portal/PortalShell";
import { applicationService } from "@/server/applications/applications.service";

/**
 * Auth pages share the application-portal frame: the pinned graphics panel on desktop and
 * the logo header on mobile. Each page renders its own `<main>` (and, for Step 0, the
 * pinned step nav) as the shell's right column.
 */
export default async function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await connection(); // Render per request, so the deadline shown isn't the build-time one.

  return (
    <DeadlineProvider notice={applicationService.getDeadlineNotice()}>
      <PortalShell>{children}</PortalShell>
    </DeadlineProvider>
  );
}
