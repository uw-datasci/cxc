import type { Metadata } from "next";

import { StaffPlaceholder } from "@/components/staff/StaffPlaceholder";
import { requireStaffPage } from "@/lib/staff/guard";

export const metadata: Metadata = { title: "Lookup" };

export default async function LookupPage() {
  const auth = await requireStaffPage("/staff/lookup");
  return (
    <StaffPlaceholder
      href="/staff/lookup"
      role={auth.role}
      track="T4 Check-in"
      summary="Find a person by name or email when a badge won't scan, and check them in by hand."
    />
  );
}
