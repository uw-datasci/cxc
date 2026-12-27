import { describe, expect, it } from "vitest";

import {
  canApply,
  canChangeRole,
  DESK_ROLES,
  grantableRoles,
  hasRole,
  REVIEWER_MIN_ROLE,
  roleAtLeast,
  ROLES,
} from "./roles";

describe("reviewing and the desk", () => {
  it("lets reviewers and up review", () => {
    expect(ROLES.filter((role) => roleAtLeast(role, REVIEWER_MIN_ROLE))).toEqual([
      "reviewer",
      "organizer",
      "superadmin",
    ]);
  });

  it("keeps reviewers off the desk", () => {
    expect(ROLES.filter((role) => hasRole(role, DESK_ROLES))).toEqual([
      "volunteer",
      "organizer",
      "superadmin",
    ]);
  });
});

describe("canApply", () => {
  it("is only for people who don't run CxC", () => {
    expect(ROLES.filter(canApply)).toEqual(["user", "hacker"]);
  });
});

describe("granting roles", () => {
  it("lets organizers grant only what ranks below them", () => {
    expect(grantableRoles("organizer")).toEqual(["user", "hacker", "volunteer", "reviewer"]);
    expect(canChangeRole("organizer", "reviewer", "user")).toBe(true);
    expect(canChangeRole("organizer", "organizer", "reviewer")).toBe(false);
    expect(canChangeRole("organizer", "reviewer", "organizer")).toBe(false);
  });

  it("lets superadmins grant anything, and nobody below organizer grant at all", () => {
    expect(grantableRoles("superadmin")).toEqual([...ROLES]);
    for (const role of ["user", "hacker", "volunteer", "reviewer"] as const) {
      expect(grantableRoles(role)).toEqual([]);
      expect(canChangeRole(role, "user", "hacker")).toBe(false);
    }
  });
});
