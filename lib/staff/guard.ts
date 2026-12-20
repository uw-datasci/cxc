import "server-only";

import { requireMinRole } from "@/lib/auth/guard";
import type { AuthContext } from "@/types/auth";

import { staffItem, type StaffHref } from "./nav";

/**
 * Gate for a staff portal page, using its `STAFF_NAV` entry. Call it in every page: a
 * layout's check does not stop its pages from rendering.
 */
export function requireStaffPage(href: StaffHref): Promise<AuthContext> {
  return requireMinRole(staffItem(href).minRole);
}
