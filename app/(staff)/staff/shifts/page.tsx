import type { Metadata } from "next";

import { StaffPlaceholder } from "@/components/staff/StaffPlaceholder";
import { requireStaffPage } from "@/lib/staff/guard";

export const metadata: Metadata = { title: "My shifts" };

export default async function MyShiftsPage() {
  const auth = await requireStaffPage("/staff/shifts");
  return (
    <StaffPlaceholder
      href="/staff/shifts"
      role={auth.role}
      track="T7 People"
      summary="The volunteer shifts you're assigned to."
    />
  );
}
