import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr";

import { DeleteRoundButton } from "@/components/admissions/DeleteRoundButton";
import { RoundApplicants } from "@/components/admissions/RoundApplicants";
import { RoundOverrides } from "@/components/admissions/RoundOverrides";
import { RoundSettingsForm } from "@/components/admissions/RoundSettingsForm";
import { StaffPageHeader } from "@/components/staff/StaffPageHeader";
import { admissions } from "@/config/admissions";
import { roleAtLeast } from "@/lib/auth/roles";
import { ADMISSIONS_HOME, SCORE_MODE_LABELS } from "@/lib/constants/admissions";
import { requireStaffPage } from "@/lib/staff/guard";
import { formatDate, formatDateTime } from "@/lib/utils/date";
import { AdmissionsService } from "@/server/admissions/admissions.service";
import type { OfferRoundDetail } from "@/types/admissions";

export const metadata: Metadata = { title: "Offer round" };

export default async function OfferRoundPage({
  params,
}: PageProps<"/admin/admissions/rounds/[roundId]">) {
  const auth = await requireStaffPage("/admin/admissions");
  const { roundId } = await params;
  const round = await new AdmissionsService(auth.userId).getRound(roundId);
  if (!round) notFound();

  const canEdit = roleAtLeast(auth.role, "superadmin");
  return (
    <div className="flex max-w-6xl flex-col gap-10">
      <StaffPageHeader href="/admin/admissions" role={auth.role} />
      <section className="flex flex-col gap-5">
        <Link
          href={ADMISSIONS_HOME}
          className="flex items-center gap-2 self-start font-mono text-sm underline-offset-4 hover:underline"
        >
          <ArrowLeftIcon aria-hidden />
          Admissions
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-header-sub font-bold uppercase">Offer round {round.number}</h2>
          {canEdit ? <DeleteRoundButton roundId={round.id} number={round.number} /> : null}
        </div>
        <p className="max-w-prose font-mono text-sm leading-relaxed">
          This is a draft. Nobody has been told anything, and sending offers isn&apos;t built
          yet.
        </p>
        {canEdit ? <RoundSettingsForm key={round.updatedAt} round={round} /> : null}
        <RoundFacts round={round} />
        <p role="status" className="font-mono text-xs">
          Last changed by {round.updatedByName}, {formatDateTime(round.updatedAt)}
        </p>
      </section>
      <RoundOverrides roundId={round.id} overrides={round.overrides} canEdit={canEdit} />
      <RoundApplicants round={round} canEdit={canEdit} />
    </div>
  );
}

function RoundFacts({ round }: { round: OfferRoundDetail }) {
  const { size, rsvpBy, scoreMode, stillInReview, applicants } = round;
  const picked = applicants.filter((applicant) => applicant.picked).length;
  const tiles = [
    { label: "Offers filled", value: `${picked} of ${size}` },
    { label: "RSVP by", value: rsvpBy ? formatDate(rsvpBy) : "Not set" },
    { label: "Ranked by", value: SCORE_MODE_LABELS[scoreMode] },
    { label: "CxC capacity", value: String(admissions.capacity) },
  ];

  return (
    <>
      <dl className="grid grid-cols-2 gap-px border border-border bg-border lg:grid-cols-4">
        {tiles.map(({ label, value }) => (
          <div key={label} className="flex flex-col-reverse justify-end gap-1 bg-card p-5">
            <dt className="font-mono text-xs tracking-widest uppercase">{label}</dt>
            <dd className="text-header-sub font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      {picked < size ? (
        <p className="border border-border bg-card p-4 font-mono text-sm">
          <strong>There aren&apos;t enough people to fill this round.</strong> Only {picked} can
          get an offer right now.
        </p>
      ) : null}
      {stillInReview > 0 ? (
        <p className="font-mono text-sm">
          {stillInReview} {stillInReview === 1 ? "application is" : "applications are"} still
          being reviewed, so this list can change.
        </p>
      ) : null}
    </>
  );
}
