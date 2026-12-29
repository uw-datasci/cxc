import { describe, expect, it } from "vitest";

import { staffHomeFor, staffNavFor } from "./nav";
import type { Role } from "@/lib/auth/roles";

const pagesFor = (role: Role) =>
  staffNavFor(role).flatMap(({ items }) => items.map(({ href }) => href));

describe("staffNavFor", () => {
  it("gives reviewers only what they need to review", () => {
    expect(pagesFor("reviewer")).toEqual([
      "/admin/applications",
      "/admin/review/practice",
      "/admin/review",
      "/admin/review/mine",
    ]);
  });

  it("gives volunteers only the desk", () => {
    expect(staffNavFor("volunteer").map(({ group }) => group)).toEqual(["desk"]);
  });

  it("keeps the desk and reviewing for organizers, but not superadmin pages", () => {
    const pages = pagesFor("organizer");
    expect(pages).toEqual(expect.arrayContaining(["/staff", "/admin/review", "/admin/people"]));
    for (const href of ["/admin/review/concerns", "/admin/applications/all"]) {
      expect(pages).not.toContain(href);
      expect(pagesFor("superadmin")).toContain(href);
    }
  });
});

describe("staffHomeFor", () => {
  it("sends each role to a page it can open", () => {
    for (const role of ["volunteer", "reviewer", "organizer", "superadmin"] as const) {
      expect(pagesFor(role)).toContain(staffHomeFor(role));
    }
    expect(staffHomeFor("hacker")).toBeNull();
  });
});
