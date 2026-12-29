import type { Metadata } from "next";

import { StaffPlaceholder } from "@/components/staff/StaffPlaceholder";
import { requireStaffPage } from "@/lib/staff/guard";

export const metadata: Metadata = { title: "Desk home" };

export default async function StaffHomePage() {
  const auth = await requireStaffPage("/staff");
  return (
    <StaffPlaceholder
      href="/staff"
      role={auth.role}
      track="T7 People"
      summary="Your shifts for today and shortcuts to the desk tools."
    />
  );
}
