import type { Metadata } from "next";

import { StaffPlaceholder } from "@/components/staff/StaffPlaceholder";
import { requireStaffPage } from "@/lib/staff/guard";

export const metadata: Metadata = { title: "Announcements" };

export default async function AnnouncementsAdminPage() {
  const auth = await requireStaffPage("/admin/announcements");
  return (
    <StaffPlaceholder
      href="/admin/announcements"
      role={auth.role}
      track="T6 Announcements"
      summary="Post, pin, edit and delete the announcements on every hacker's Home."
    />
  );
}
