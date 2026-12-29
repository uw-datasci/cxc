import type { Metadata } from "next";

import { StaffPlaceholder } from "@/components/staff/StaffPlaceholder";
import { requireStaffPage } from "@/lib/staff/guard";

export const metadata: Metadata = { title: "Volunteers" };

export default async function VolunteersAdminPage() {
  const auth = await requireStaffPage("/admin/volunteers");
  return (
    <StaffPlaceholder
      href="/admin/volunteers"
      role={auth.role}
      track="T7 People"
      summary="Review volunteer sign-ups, create shifts and assign volunteers."
    />
  );
}
