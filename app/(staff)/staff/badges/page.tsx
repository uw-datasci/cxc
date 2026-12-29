import type { Metadata } from "next";

import { StaffPlaceholder } from "@/components/staff/StaffPlaceholder";
import { requireStaffPage } from "@/lib/staff/guard";

export const metadata: Metadata = { title: "Badge desk" };

export default async function BadgeDeskPage() {
  const auth = await requireStaffPage("/staff/badges");
  return (
    <StaffPlaceholder
      href="/staff/badges"
      role={auth.role}
      track="Badge spec W1"
      summary="Look someone up at registration, get their tag URL and write it to an NFC tag."
    />
  );
}
