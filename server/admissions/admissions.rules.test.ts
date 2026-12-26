import { describe, expect, it } from "vitest";

import {
  DRAFT_ROUND_LABELS,
  MAX_OVERRIDE_REASON,
  MAX_ROUND_SIZE,
  RANKING_CSV_HEADERS,
} from "@/lib/constants/admissions";
import type { ExportedApplicant } from "@/types/admissions";

import {
  draftRoundLabel,
  overrideStatus,
  parseOverride,
  parseRoundSettings,
  rankingCsvRows,
} from "./admissions.rules";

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

describe("draftRoundLabel", () => {
  it("names every place in the draft round", () => {
    expect(draftRoundLabel({ override: null, picked: true })).toBe(DRAFT_ROUND_LABELS.picked);
    expect(draftRoundLabel({ override: "include", picked: true })).toBe(
      DRAFT_ROUND_LABELS.pickedIncluded
    );
    expect(draftRoundLabel({ override: "include", picked: false })).toBe(
      DRAFT_ROUND_LABELS.includedNotPicked
    );
    expect(draftRoundLabel({ override: "exclude", picked: false })).toBe(
      DRAFT_ROUND_LABELS.excluded
    );
    expect(draftRoundLabel({ override: null, picked: false })).toBeNull();
  });
});

describe("rankingCsvRows", () => {
  const applicant: ExportedApplicant = {
    applicationId: "00000000-0000-4000-8000-000000000001",
    rank: 1,
    name: "Ada Lovelace",
    email: "ada@example.com",
    university: null,
    adjusted: 4.256,
    raw: 3.999,
    reviewCount: 2,
    champions: 1,
    concernOpen: true,
    draftRound: { override: "include", picked: true },
  };

  it("leaves the draft column out when there's no draft", () => {
    expect(rankingCsvRows([applicant], null)).toEqual([
      [...RANKING_CSV_HEADERS],
      [1, "Ada Lovelace", "ada@example.com", null, 4.26, 4, 2, 1, "Yes"],
    ]);
  });

  it("adds the draft column, blank for people it doesn't touch", () => {
    const untouched = { ...applicant, rank: 2, concernOpen: false, draftRound: null };
    const rows = rankingCsvRows([applicant, untouched], 3);
    expect(rows[0]!.at(-1)).toBe("Draft round 3");
    expect(rows[1]!.at(-1)).toBe(DRAFT_ROUND_LABELS.pickedIncluded);
    expect(rows[2]!.slice(-2)).toEqual([null, null]);
  });

  it("never has more columns than headers", () => {
    for (const draft of [null, 1]) {
      const [header, ...rows] = rankingCsvRows([applicant], draft);
      for (const row of rows) expect(row).toHaveLength(header!.length);
    }
  });
});
