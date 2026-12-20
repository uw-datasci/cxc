import type { Metadata } from "next";

import { StaffPlaceholder } from "@/components/staff/StaffPlaceholder";
import { requireStaffPage } from "@/lib/staff/guard";

export const metadata: Metadata = { title: "Judging" };

export default async function JudgingAdminPage() {
  const auth = await requireStaffPage("/admin/judging");
  return (
    <StaffPlaceholder
      href="/admin/judging"
      role={auth.role}
      track="Judging J0-J1"
      summary="Upload the Devpost export, resolve unmatched members, then preview and publish the judging schedule."
    />
  );
}
