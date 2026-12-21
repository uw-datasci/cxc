import { REVIEWER_MIN_ROLE, roleAtLeast, type Role } from "@/lib/auth/roles";

export type StaffNavGroup = "desk" | "review" | "manage";

export type StaffNavItem = {
  href: string;
  label: string;
  minRole: Role;
  group: StaffNavGroup;
};

export type StaffNavSection = { group: StaffNavGroup; items: StaffNavItem[] };

/**
 * Every staff portal page. Drives both the sidebar and each page's guard
 * (`requireStaffPage`), so who sees a link and who can open the page never drift apart.
 */
export const STAFF_NAV = [
  { href: "/staff", label: "Desk home", minRole: "volunteer", group: "desk" },
  { href: "/staff/lookup", label: "Lookup", minRole: "volunteer", group: "desk" },
  { href: "/staff/badges", label: "Badge desk", minRole: "volunteer", group: "desk" },
  { href: "/staff/shifts", label: "My shifts", minRole: "volunteer", group: "desk" },
  {
    href: "/admin/applications",
    label: "Applications",
    minRole: REVIEWER_MIN_ROLE,
    group: "review",
  },
  {
    href: "/admin/review/practice",
    label: "Practice",
    minRole: REVIEWER_MIN_ROLE,
    group: "review",
  },
  { href: "/admin/review", label: "Review", minRole: REVIEWER_MIN_ROLE, group: "review" },
  {
    href: "/admin/review/mine",
    label: "My reviews",
    minRole: REVIEWER_MIN_ROLE,
    group: "review",
  },
  { href: "/admin/review/concerns", label: "Concerns", minRole: "organizer", group: "review" },
  { href: "/admin/review/stats", label: "Stats", minRole: "organizer", group: "review" },
  {
    href: "/admin/admissions",
    label: "Admissions",
    minRole: "organizer",
    group: "review",
  },
  { href: "/admin", label: "Overview", minRole: "organizer", group: "manage" },
  { href: "/admin/people", label: "People", minRole: "organizer", group: "manage" },
  { href: "/admin/events", label: "Events", minRole: "organizer", group: "manage" },
  {
    href: "/admin/announcements",
    label: "Announcements",
    minRole: "organizer",
    group: "manage",
  },
  { href: "/admin/guests", label: "Guests", minRole: "organizer", group: "manage" },
  { href: "/admin/volunteers", label: "Volunteers", minRole: "organizer", group: "manage" },
  { href: "/admin/judging", label: "Judging", minRole: "organizer", group: "manage" },
] as const satisfies readonly StaffNavItem[];

export type StaffHref = (typeof STAFF_NAV)[number]["href"];

export const STAFF_GROUP_LABEL: Record<StaffNavGroup, string> = {
  desk: "Desk",
  review: "Review",
  manage: "Manage",
};

export function staffItem(href: StaffHref): StaffNavItem {
  return STAFF_NAV.find((item) => item.href === href)!;
}

/** The groups `role` can see, in order, each with its visible items. */
export function staffNavFor(role: Role): StaffNavSection[] {
  const visible: StaffNavItem[] = STAFF_NAV.filter((item) => roleAtLeast(role, item.minRole));
  return (Object.keys(STAFF_GROUP_LABEL) as StaffNavGroup[])
    .map((group) => ({ group, items: visible.filter((item) => item.group === group) }))
    .filter(({ items }) => items.length > 0);
}

/** Where the profile menu's "Staff portal" link goes, or `null` below volunteer. */
export function staffHomeFor(role: Role): StaffHref | null {
  if (roleAtLeast(role, "organizer")) return "/admin";
  if (roleAtLeast(role, "volunteer")) return "/staff";
  return null;
}
