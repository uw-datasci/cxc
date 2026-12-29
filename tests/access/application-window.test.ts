import { NextRequest } from "next/server";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import * as continuePage from "@/app/(portal)/apply/continue/page";
import * as personalPage from "@/app/(portal)/apply/personal/page";
import * as questionsPage from "@/app/(portal)/apply/questions/page";
import * as reviewPage from "@/app/(portal)/apply/review/page";
import * as submittedPage from "@/app/(portal)/apply/submitted/page";
import { PUT as attachResume } from "@/app/api/applications/resume/route";
import { POST as createUpload } from "@/app/api/applications/resume/upload-url/route";
import { PUT as saveStep } from "@/app/api/applications/steps/[step]/route";
import { POST as submit } from "@/app/api/applications/submit/route";
import { NotOpenScreen } from "@/components/portal/NotOpenScreen";
import { clientConfig } from "@/config/client";
import { serverConfig } from "@/config/server";

import { addSubmittedApplication, db, migrate, seed, USERS, uuid } from "./database";
import { signIn } from "./session";

vi.mock("@/config/db", async () => ({ sql: (await import("./database")).testSql }));
vi.mock("@/lib/auth/server", async () => ({ auth: (await import("./session")).testAuth }));
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  connection: async () => {},
}));

const AGREEMENTS = {
  mlhCodeOfConduct: true,
  mlhDataSharing: true,
  mlhEmails: false,
  cxcTerms: true,
};
const DRAFT_ID = uuid(101);

const at = (iso: string, offset = 0) => vi.setSystemTime(Date.parse(iso) + offset);
const beforeLaunch = () => at(clientConfig.launchAt, -1000);
const whileOpen = () => at(serverConfig.applicationsDueAt, -1000);
const whileExtended = () => at(serverConfig.applicationsExtendedTo, -1000);
const afterClosing = () => at(serverConfig.applicationsExtendedTo);

/** A finished draft, so nothing but the clock can stop it being submitted. */
async function addFinishedDraft() {
  await addSubmittedApplication(DRAFT_ID, USERS.user.id);
  await db.query(
    "UPDATE application SET status = 'draft', submitted_at = NULL, skills = '{programming}' WHERE id = $1",
    [DRAFT_ID]
  );
}

const request = (method: string, body: unknown) =>
  new NextRequest("http://localhost/api", { method, body: JSON.stringify(body) });

/**
 * Every write an applicant can make. The resume ones send bad input, since there is no file
 * storage here: a 400 means the clock let them through.
 */
async function writeAll(): Promise<number[]> {
  const context = { params: Promise.resolve({ step: "profile" }) };
  const none = { params: Promise.resolve({}) };
  const profile = { firstName: "Uma", lastName: "User", preferredName: null };
  const responses = [
    await saveStep(request("PUT", profile), context),
    await createUpload(request("POST", {}), none),
    await attachResume(request("PUT", {}), none),
    await submit(request("POST", AGREEMENTS), none),
  ];
  return responses.map(({ status }) => status);
}

type Page = { default: (props: never) => Promise<unknown> };

/** Where a page redirects to, or the phase of the "not open" screen it shows, or "form". */
async function open(page: Page): Promise<string> {
  try {
    const element = (await page.default({ searchParams: Promise.resolve({}) } as never)) as {
      type: unknown;
      props: { phase: string };
    };
    return element.type === NotOpenScreen ? element.props.phase : "form";
  } catch (error) {
    const digest = (error as { digest?: unknown }).digest;
    if (typeof digest !== "string") throw error;
    return digest.split(";")[2];
  }
}

const STEP_PAGES = [continuePage, personalPage, questionsPage, reviewPage] as Page[];
const openSteps = () => Promise.all(STEP_PAGES.map(open));

beforeAll(migrate);
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  await seed();
  await addFinishedDraft();
  signIn(USERS.user);
});
afterEach(() => {
  vi.useRealTimers();
});

describe("applicants' writes", () => {
  it.each([
    ["while open", whileOpen],
    ["while extended", whileExtended],
  ])("go through %s", async (_when, setClock) => {
    setClock();
    expect(await writeAll()).toEqual([200, 400, 400, 200]);
  });

  it.each([
    ["before launch", beforeLaunch],
    ["after closing", afterClosing],
  ])("are refused %s", async (_when, setClock) => {
    setClock();
    expect(await writeAll()).toEqual([403, 403, 403, 403]);
    const { rows } = await db.query("SELECT status FROM application WHERE id = $1", [DRAFT_ID]);
    expect(rows).toEqual([{ status: "draft" }]);
  });
});

describe("the application steps", () => {
  it.each([
    ["not_open", beforeLaunch],
    ["form", whileOpen],
    ["form", whileExtended],
    ["closed", afterClosing],
  ])("show %s to someone with a draft", async (expected, setClock) => {
    setClock();
    expect(await openSteps()).toEqual([expected, expected, expected, expected]);
  });

  it("say closed to someone who never started", async () => {
    signIn(USERS.hacker);
    afterClosing();
    expect(await openSteps()).toEqual(Array(4).fill("closed"));
  });

  it("still lead a submitted applicant to their confirmation after closing", async () => {
    signIn(USERS.applicant);
    afterClosing();
    expect(await openSteps()).toEqual(Array(4).fill("/apply/submitted"));
    expect(await open(submittedPage as Page)).toBe("form");
  });
});
