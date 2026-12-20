import { PortalShell } from "@/components/portal/PortalShell";

/**
 * Auth pages share the application-portal frame: the pinned graphics panel on desktop and
 * the logo header on mobile. Each page renders its own `<main>` (and, for Step 0, the
 * pinned step nav) as the shell's right column.
 */
export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <PortalShell>{children}</PortalShell>;
}
