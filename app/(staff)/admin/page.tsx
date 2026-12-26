import type { Metadata } from "next";

import { StaffPlaceholder } from "@/components/staff/StaffPlaceholder";
import { requireStaffPage } from "@/lib/staff/guard";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminOverviewPage() {
  const auth = await requireStaffPage("/admin");
  return (
    <StaffPlaceholder
      href="/admin"
      role={auth.role}
      track="T7 People"
      summary="Counts of accepted, confirmed, declined and checked-in people."
    />
  );
}
