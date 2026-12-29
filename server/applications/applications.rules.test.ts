import { describe, expect, it } from "vitest";

import { clientConfig } from "@/config/client";
import { serverConfig } from "@/config/server";

import { applicationPhase, deadlineNotice } from "./applications.rules";

const LAUNCH = Date.parse(clientConfig.launchAt);
const DUE = Date.parse(serverConfig.applicationsDueAt);
const EXTENDED = Date.parse(serverConfig.applicationsExtendedTo);
const SECOND = 1000;

describe("applicationPhase", () => {
  it.each([
    ["not_open", "just before launch", LAUNCH - SECOND],
    ["open", "at launch", LAUNCH],
    ["open", "just before the due date", DUE - SECOND],
    ["extended", "at the due date", DUE],
    ["extended", "just before the extended date", EXTENDED - SECOND],
    ["closed", "at the extended date", EXTENDED],
  ])("is %s %s", (phase, _when, now) => {
    expect(applicationPhase(now)).toBe(phase);
  });
});

describe("deadlineNotice", () => {
  it("says nothing before launch", () => {
    expect(deadlineNotice(LAUNCH - SECOND)).toBeNull();
  });

  it("gives no hint of the extension before the due date passes", () => {
    const notice = deadlineNotice(DUE - SECOND);
    expect(notice).toMatchObject({
      date: "January 8 at 11:59 PM ET",
      refreshAt: serverConfig.applicationsDueAt,
    });
    expect(JSON.stringify(notice)).not.toMatch(/exten|january 10|2027-01-1/i);
  });

  it("shows both dates once extended", () => {
    expect(deadlineNotice(DUE)).toMatchObject({
      tag: "Extended",
      previousDate: "January 8",
      date: "January 10 at 11:59 PM ET",
      refreshAt: serverConfig.applicationsExtendedTo,
    });
  });

  it("has no date left once closed", () => {
    expect(deadlineNotice(EXTENDED)).toEqual({
      label: "Applications closed",
      summary: "Applications are closed.",
    });
  });
});
