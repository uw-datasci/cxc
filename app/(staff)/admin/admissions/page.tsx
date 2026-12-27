import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DownloadSimpleIcon } from "@phosphor-icons/react/dist/ssr";

import { ApplicantDrawer } from "@/components/admissions/ApplicantDrawer";
import { ApplicantTable } from "@/components/admissions/ApplicantTable";
import { RoundSettingsForm } from "@/components/admissions/RoundSettingsForm";
import { StaffPageHeader } from "@/components/staff/StaffPageHeader";
import { Button } from "@/components/ui/button";
import { roleAtLeast } from "@/lib/auth/roles";
import {
  ADMISSIONS_HOME,
  rankingCsvPath,
  roundPath,
  SCORE_MODE_LABELS,
} from "@/lib/constants/admissions";
import { requireStaffPage } from "@/lib/staff/guard";
import { formatDate } from "@/lib/utils/date";
import { textParam } from "@/lib/utils/search-params";
import { AdmissionsService } from "@/server/admissions/admissions.service";
import {
  SCORE_MODES,
  type OfferRoundSummary,
  type Ranking,
  type ScoreMode,
} from "@/types/admissions";

export const metadata: Metadata = { title: "Admissions" };

export default async function AdmissionsPage({ searchParams }: PageProps<"/admin/admissions">) {
  const auth = await requireStaffPage("/admin/admissions");
  const params = await searchParams;
  const scoreMode: ScoreMode = textParam(params.score) === "raw" ? "raw" : "adjusted";
  const page = Math.min(Math.max(1, Math.trunc(Number(textParam(params.page))) || 1), 10_000);

  const isSuperadmin = roleAtLeast(auth.role, "superadmin");
  const admissions = new AdmissionsService(auth.userId);
  const [rounds, ranking] = await Promise.all([
    admissions.listRounds(),
    admissions.getRanking(scoreMode, page),
  ]);
  if (page > ranking.pages) redirect(rankingHref(scoreMode, ranking.pages));

  return (
    <div className="flex max-w-6xl flex-col gap-10">
      <StaffPageHeader
        href="/admin/admissions"
        role={auth.role}
        description="Every fully reviewed application, best first, and the round of offers you're putting together. Unlike in review, names show here."
      />
      <OfferRounds rounds={rounds} canEdit={isSuperadmin} />
      <RankingSection ranking={ranking} isSuperadmin={isSuperadmin} />
    </div>
  );
}

function OfferRounds({ rounds, canEdit }: { rounds: OfferRoundSummary[]; canEdit: boolean }) {
  return (
    <section aria-labelledby="offer-round" className="flex flex-col gap-4">
      <h2 id="offer-round" className="text-header-small font-bold uppercase">
        Offer round
      </h2>
      {rounds.map((round) => (
        <div
          key={round.id}
          className="flex flex-wrap items-center justify-between gap-4 border border-border bg-card p-5"
        >
          <div className="flex flex-col gap-1">
            <h3 className="text-header-tiny font-bold">Round {round.number}, draft</h3>
            <p className="font-mono text-sm">
              {round.picked} of {round.size} offers filled
              {round.rsvpBy ? ` · RSVP by ${formatDate(round.rsvpBy)}` : " · No RSVP date yet"}
            </p>
          </div>
          <Button asChild>
            <Link href={roundPath(round.id)}>{canEdit ? "Edit round" : "View round"}</Link>
          </Button>
        </div>
      ))}
      {rounds.length === 0 && canEdit ? (
        <>
          <p className="max-w-prose font-mono text-sm leading-relaxed">
            Set up a draft to see who&apos;d get an offer. You can change everything later, and
            nobody is notified.
          </p>
          <RoundSettingsForm />
        </>
      ) : null}
      {rounds.length === 0 && !canEdit ? (
        <p className="font-mono text-sm">No round yet. A superadmin sets it up.</p>
      ) : null}
    </section>
  );
}

function RankingSection({
  ranking,
  isSuperadmin,
}: {
  ranking: Ranking;
  isSuperadmin: boolean;
}) {
  const { applicants, scoreMode, total, stillInReview, page, pages } = ranking;

  return (
    <section aria-labelledby="ranking" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="ranking" className="text-header-small font-bold uppercase">
          Ranking ({total})
        </h2>
        <div className="flex flex-wrap gap-2">
          <nav aria-label="Rank by" className="flex gap-2">
            {SCORE_MODES.map((mode) => (
              <Button
                key={mode}
                asChild
                size="sm"
                variant={mode === scoreMode ? "default" : "outline"}
              >
                <Link
                  href={rankingHref(mode)}
                  aria-current={mode === scoreMode ? "true" : undefined}
                >
                  {SCORE_MODE_LABELS[mode]}
                </Link>
              </Button>
            ))}
          </nav>
          {isSuperadmin && total > 0 ? (
            <Button asChild size="sm" variant="outline">
              <a href={rankingCsvPath(scoreMode)} download>
                <DownloadSimpleIcon aria-hidden />
                Download CSV
              </a>
            </Button>
          ) : null}
        </div>
      </div>
      {isSuperadmin && total > 0 ? (
        <p className="max-w-prose font-mono text-sm leading-relaxed">
          The CSV has all {total} fully reviewed applications, ranked by{" "}
          {SCORE_MODE_LABELS[scoreMode].toLowerCase()}. It includes emails, so keep it within
          the team.
        </p>
      ) : null}
      {stillInReview > 0 ? (
        <p className="font-mono text-sm">
          {stillInReview} {stillInReview === 1 ? "application is" : "applications are"} still
          being reviewed, so this order can change.
        </p>
      ) : null}
      {applicants.length > 0 ? (
        <ApplicantDrawer key={`${scoreMode}-${page}`}>
          <ApplicantTable
            label="Ranking"
            applicants={applicants}
            scoreMode={scoreMode}
            linkConcerns={isSuperadmin}
          />
        </ApplicantDrawer>
      ) : (
        <p className="font-mono text-sm">No application has all its reviews yet.</p>
      )}
      {pages > 1 ? (
        <nav aria-label="Ranking pages" className="flex items-center gap-4 font-mono text-sm">
          {page > 1 ? (
            <Button asChild size="sm" variant="outline">
              <Link href={rankingHref(scoreMode, page - 1)}>Previous</Link>
            </Button>
          ) : null}
          <span>
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Button asChild size="sm" variant="outline">
              <Link href={rankingHref(scoreMode, page + 1)}>Next</Link>
            </Button>
          ) : null}
        </nav>
      ) : null}
    </section>
  );
}

function rankingHref(scoreMode: ScoreMode, page = 1) {
  return `${ADMISSIONS_HOME}?score=${scoreMode}&page=${page}` as const;
}
