"use client";

import { Answer, ProfileLink } from "@/components/review/ApplicationEvidence";
import { ResumeButton } from "@/components/review/ResumeButton";
import { DrawerBody } from "@/components/staff/RowDrawer";
import { SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { fetchApplication, fetchApplicationResumeUrl } from "@/lib/api/applications";
import {
  APPLICATION_QUESTIONS,
  HACKATHON_EXPERIENCE_LABELS,
  SKILL_LABELS,
} from "@/lib/constants/application-form";
import { formatDateTime } from "@/lib/utils/date";
import type { Application, ApplicationListItem } from "@/types/application";

/** Everything one applicant sent, for a `RowDrawer`. */
export function ApplicationPanel({ application }: { application: ApplicationListItem }) {
  const { id, name, email, submittedAt, updatedAt } = application;
  return (
    <>
      <SheetHeader className="border-b border-border p-6 pr-14">
        <SheetTitle className="text-header-small font-bold">{name ?? "No name yet"}</SheetTitle>
        <SheetDescription className="font-mono break-words text-foreground">
          {[
            email,
            submittedAt
              ? `Submitted ${formatDateTime(submittedAt)}`
              : `Draft, last saved ${formatDateTime(updatedAt)}`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </SheetDescription>
      </SheetHeader>
      <DrawerBody
        id={id}
        load={fetchApplication}
        errorText="This application couldn't be loaded. Close it and try again."
      >
        {(loaded) => <ApplicationContent application={loaded} />}
      </DrawerBody>
    </>
  );
}

function ApplicationContent({ application }: { application: Application }) {
  const { id, profile, personal, questions, agreements } = application;

  return (
    <>
      <Section title="Personal information">
        <Facts
          facts={[
            ["Preferred name", profile.preferredName],
            ["Phone", personal.phone],
            ["Age", personal.age === null ? null : String(personal.age)],
            ["Country", personal.country],
            ["University", personal.university],
            ["Program", personal.program],
            ["Level of study", personal.yearOfStudy],
            ["Gender", personal.gender],
            ["Ethnicity", personal.ethnicity],
            ["Dietary restrictions", personal.dietaryRestrictions],
            ["T-shirt size", personal.tshirtSize],
            ["Discord", personal.discord],
            ["X", personal.xHandle],
          ]}
        />
      </Section>
      <Section title="Experience">
        <Facts
          facts={[
            ["Hackathons attended", personal.hackathonsAttended],
            [
              "Hackathon experience",
              personal.hackathonExperience
                .map((item) => HACKATHON_EXPERIENCE_LABELS[item])
                .join(", "),
            ],
            [
              "Strongest skills",
              personal.skills.map((skill) => SKILL_LABELS[skill]).join(", "),
            ],
          ]}
        />
      </Section>
      <Section title="Resume and links">
        {personal.resumeKey ? (
          <ResumeButton getUrl={() => fetchApplicationResumeUrl(id)} />
        ) : (
          <p className="font-mono text-sm">No resume.</p>
        )}
        <ProfileLink label="GitHub" value={personal.github} />
        <ProfileLink label="LinkedIn" value={personal.linkedin} />
      </Section>
      <Section title="Answers">
        {APPLICATION_QUESTIONS.map((question) => (
          <Answer key={question.key} question={question} answers={questions} />
        ))}
      </Section>
      <Section title="Agreements">
        <Facts
          facts={[
            ["CxC Terms and Privacy Policy", yesNo(agreements.cxcTerms)],
            ["MLH Code of Conduct", yesNo(agreements.mlhCodeOfConduct)],
            ["Share data with MLH", yesNo(agreements.mlhDataSharing)],
            ["Emails from MLH", yesNo(agreements.mlhEmails)],
            ["Share resume with sponsors", yesNo(personal.resumeSponsorConsent)],
          ]}
        />
      </Section>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-b border-border pb-6 last:border-b-0 last:pb-0">
      <h3 className="font-mono text-xs tracking-widest uppercase">{title}</h3>
      {children}
    </section>
  );
}

function Facts({ facts }: { facts: [label: string, value: string | null][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      {facts.map(([label, value]) => (
        <div key={label} className="flex min-w-0 flex-col gap-1">
          <dt className="text-sm font-bold">{label}</dt>
          <dd className="font-mono text-sm break-words">{value || "Not given"}</dd>
        </div>
      ))}
    </dl>
  );
}

function yesNo(value: boolean): string {
  return value ? "Yes" : "No";
}
