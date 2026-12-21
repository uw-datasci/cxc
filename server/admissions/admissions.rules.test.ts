import { describe, expect, it } from "vitest";

import { MAX_OVERRIDE_REASON, MAX_ROUND_SIZE } from "@/lib/constants/admissions";

import { overrideStatus, parseOverride, parseRoundSettings } from "./admissions.rules";

const NOW = new Date("2027-01-10T17:00:00Z");
const settings = { size: 200, rsvpDate: "2027-01-20", scoreMode: "adjusted" };
const parse = (change: object, now = NOW) =>
  parseRoundSettings({ ...settings, ...change }, now);

describe("parseRoundSettings", () => {
  it("keeps valid settings and drops anything else", () => {
    expect(parse({ status: "sent" })).toEqual({ ok: true, value: settings });
    expect(parse({ rsvpDate: null }).ok).toBe(true);
  });

  it.each([0, -1, 1.5, NaN, MAX_ROUND_SIZE + 1, "200", null])("refuses %s offers", (size) => {
    expect(parse({ size }).ok).toBe(false);
  });

  it.each(["", "2027-02-30", "20-01-2027", "2027-01-20T00:00:00Z", undefined, 5])(
    "refuses %s as an RSVP date",
    (rsvpDate) => {
      expect(parse({ rsvpDate }).ok).toBe(false);
    }
  );

  it("compares the RSVP date with today in Toronto, not in UTC", () => {
    const lateEvening = new Date("2027-01-11T03:00:00Z");
    expect(parse({ rsvpDate: "2027-01-10" }, lateEvening).ok).toBe(true);
    expect(parse({ rsvpDate: "2027-01-09" }, lateEvening).ok).toBe(false);
  });

  it("refuses an unknown score mode or no body", () => {
    expect(parse({ scoreMode: "champion" }).ok).toBe(false);
    expect(parseRoundSettings(null, NOW).ok).toBe(false);
  });
});

describe("parseOverride", () => {
  it("trims the reason", () => {
    expect(parseOverride({ action: "include", reason: "  Strong project " })).toEqual({
      ok: true,
      value: { action: "include", reason: "Strong project" },
    });
  });

  it("needs a known action and a reason that fits", () => {
    expect(parseOverride({ action: "accept", reason: "x" }).ok).toBe(false);
    expect(parseOverride({ action: "exclude", reason: "  " }).ok).toBe(false);
    expect(
      parseOverride({ action: "exclude", reason: "x".repeat(MAX_OVERRIDE_REASON + 1) }).ok
    ).toBe(false);
  });
});

describe("overrideStatus", () => {
  const include = {
    action: "include" as const,
    picked: false,
    concernOpen: false,
    disqualified: false,
    reviewCount: 2,
    reviewsNeeded: 2,
  };

  it("says why an include has no place", () => {
    expect(overrideStatus({ ...include, picked: true })).toBe("applied");
    expect(overrideStatus(include)).toBe("round_full");
    expect(overrideStatus({ ...include, concernOpen: true })).toBe("concern_open");
    expect(overrideStatus({ ...include, reviewsNeeded: 3 })).toBe("needs_review");
    expect(overrideStatus({ ...include, reviewsNeeded: null })).toBe("not_in_queue");
    expect(overrideStatus({ ...include, reviewsNeeded: null, disqualified: true })).toBe(
      "disqualified"
    );
  });

  it("always applies an exclude", () => {
    expect(overrideStatus({ ...include, action: "exclude", concernOpen: true })).toBe(
      "applied"
    );
  });
});
