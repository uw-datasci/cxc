import type { Metadata } from "next";

import { StaffShell } from "@/components/staff/StaffShell";
import { requireMinRole } from "@/lib/auth/guard";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Shell for /staff and /admin. Each page still calls `requireStaffPage` itself. */
export default async function StaffLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const auth = await requireMinRole("volunteer");
  return <StaffShell auth={auth}>{children}</StaffShell>;
}
