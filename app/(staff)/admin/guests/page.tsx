import type { Metadata } from "next";

import { StaffPlaceholder } from "@/components/staff/StaffPlaceholder";
import { requireStaffPage } from "@/lib/staff/guard";

export const metadata: Metadata = { title: "Guests" };

export default async function GuestsAdminPage() {
  const auth = await requireStaffPage("/admin/guests");
  return (
    <StaffPlaceholder
      href="/admin/guests"
      role={auth.role}
      track="T7 People"
      summary="Add mentors, judges and sponsors for the directory and their badges."
    />
  );
}
