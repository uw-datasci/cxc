"use client";

import { ArrowSquareOutIcon, LockSimpleIcon } from "@phosphor-icons/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { fetchResumeUrl } from "@/lib/api/review";
import {
  APPLICATION_QUESTIONS,
  HACKATHON_EXPERIENCE_LABELS,
  SKILL_LABELS,
} from "@/lib/constants/application-form";
import type { QuestionsStep } from "@/types/application";
import type { ResumeEvidence, ReviewView, RubricCriterion } from "@/types/review";

type ApplicationEvidenceProps = {
  criterion: RubricCriterion;
  view: ReviewView;
  resume: ResumeEvidence | null;
  resumeText?: string | null;
};

/**
 * What one criterion reads, in the order of its `reads`. Practice applications have no resume
 * file, so they pass `resumeText`.
 */
export function ApplicationEvidence({
  criterion,
  view,
  resume,
  resumeText,
}: ApplicationEvidenceProps) {
  if (criterion.reads.includes("resumeKey")) {
    return (
      <ResumePanel applicationId={view.applicationId} resume={resume} resumeText={resumeText} />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {criterion.reads.map((field) => {
        const question = APPLICATION_QUESTIONS.find(({ key }) => key === field);
        if (question) {
          return <Answer key={field} question={question} answers={view.answers} />;
        }
        if (field === "skills") {
          return (
            <Fact
              key={field}
              label="Strongest skills"
              value={view.skills.map((skill) => SKILL_LABELS[skill]).join(", ")}
            />
          );
        }
        if (field === "hackathonExperience") {
          return (
            <Fact
              key={field}
              label="Hackathon experience"
              value={view.hackathonExperience
                .map((item) => HACKATHON_EXPERIENCE_LABELS[item])
                .join(", ")}
            />
          );
        }
        return null;
      })}
    </div>
  );
}

type AnswerProps = {
  question: (typeof APPLICATION_QUESTIONS)[number];
  answers: QuestionsStep;
};

export function Answer({ question, answers }: AnswerProps) {
  const answer = answers[question.key]?.trim();
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-bold">{question.prompt}</h3>
      <p className="font-mono text-sm leading-relaxed break-words whitespace-pre-wrap">
        {answer || <span className="text-muted-foreground">Left blank</span>}
      </p>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-sm font-bold">{label}</h3>
      <p className="font-mono text-sm leading-relaxed break-words whitespace-pre-wrap">
        {value || "Not given"}
      </p>
    </div>
  );
}

type ResumePanelProps = {
  applicationId: string;
  resume: ResumeEvidence | null;
  resumeText?: string | null;
};

function ResumePanel({ applicationId, resume, resumeText }: ResumePanelProps) {
  const [error, setError] = useState<string | null>(null);

  if (!resume) {
    return (
      <p className="flex items-start gap-3 font-mono text-sm leading-relaxed">
        <LockSimpleIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
        The resume and links open once you&apos;ve scored the written answers, because they show
        who the applicant is.
      </p>
    );
  }

  async function handleOpen() {
    setError(null);
    // Opened before the request, or the browser blocks it as a pop-up.
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    try {
      const url = await fetchResumeUrl(applicationId);
      if (tab) tab.location.href = url;
      else window.location.assign(url);
    } catch (failure) {
      tab?.close();
      setError(failure instanceof Error ? failure.message : "The resume couldn't be opened.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-start gap-2">
        {resumeText ? (
          <Fact label="Resume" value={resumeText} />
        ) : resume.hasResume ? (
          <Button variant="outline" onClick={handleOpen}>
            Open resume
            <ArrowSquareOutIcon aria-hidden />
          </Button>
        ) : (
          <p className="font-mono text-sm">No resume.</p>
        )}
        {error ? (
          <p role="alert" className="font-mono text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
      <ProfileLink label="GitHub" value={resume.github} />
      <ProfileLink label="LinkedIn" value={resume.linkedin} />
      <Fact label="Hackathons attended" value={resume.hackathonsAttended} />
    </div>
  );
}

/** Applicants type these by hand, so only a real web address becomes a link. */
function ProfileLink({ label, value }: { label: string; value: string | null }) {
  if (!value || !isWebAddress(value)) return <Fact label={label} value={value} />;
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-sm font-bold">{label}</h3>
      <a
        href={value}
        target="_blank"
        rel="noopener noreferrer"
        className="font-mono text-sm break-all underline underline-offset-4 hover:text-primary"
      >
        {value}
      </a>
    </div>
  );
}

function isWebAddress(value: string): boolean {
  return URL.canParse(value) && ["http:", "https:"].includes(new URL(value).protocol);
}
