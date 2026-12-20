import type { Metadata } from "next";

import { StaffPlaceholder } from "@/components/staff/StaffPlaceholder";
import { requireStaffPage } from "@/lib/staff/guard";

export const metadata: Metadata = { title: "Events" };

export default async function EventsAdminPage() {
  const auth = await requireStaffPage("/admin/events");
  return (
    <StaffPlaceholder
      href="/admin/events"
      role={auth.role}
      track="T3 Events + Schedule"
      summary="Create, edit and remove schedule events, and mark which ones need check-in."
    />
  );
}
