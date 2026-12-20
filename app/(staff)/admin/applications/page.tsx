import type { Metadata } from "next";

import { StaffPlaceholder } from "@/components/staff/StaffPlaceholder";
import { requireStaffPage } from "@/lib/staff/guard";

export const metadata: Metadata = { title: "Applications" };

export default async function ApplicationsAdminPage() {
  const auth = await requireStaffPage("/admin/applications");
  return (
    <StaffPlaceholder
      href="/admin/applications"
      role={auth.role}
      track="Application review"
      summary="Review submitted applications and record a decision."
    />
  );
}
