import type { Metadata } from "next";
import Link from "next/link";

import { LegalDocument, LegalList, LegalSection } from "@/components/legal/LegalDocument";
import { LEGAL_CONTACT_EMAIL, LEGAL_ROUTES, MLH_POLICY_LINKS } from "@/lib/constants/legal";

export const metadata: Metadata = { title: "Privacy Policy" };

// TODO: have a UW Data Science Club exec review this policy before launch. It is a draft
// written from what the application collects, not legal advice; confirm the retention period.

/** CxC's Privacy Policy: what the application collects, why, and who it is shared with. */
export default function PrivacyPage() {
  const contact = <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a>;

  return (
    <LegalDocument
      title="Privacy Policy"
      intro={
        <p>
          This policy explains what personal information CxC collects when you create an account
          and apply, how we use it, and who we share it with. By applying, you agree to this
          policy and our <Link href={LEGAL_ROUTES.terms}>Terms</Link>.
        </p>
      }
    >
      <LegalSection title="1. Who we are">
        <p>
          CxC is a data science competition run by the University of Waterloo Data Science Club
          (&ldquo;UWDSC&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;), a student club. Reach us
          about anything in this policy at {contact}.
        </p>
      </LegalSection>

      <LegalSection title="2. What we collect">
        <LegalList>
          <li>
            <strong>Account:</strong> your name, email address, and password (stored hashed), or
            your Google or GitHub sign-in.
          </li>
          <li>
            <strong>Application:</strong> phone number, country of residence, university,
            program, level of study, age, dietary restrictions, T-shirt size, hackathon
            experience, skills, Discord and GitHub usernames, your resume, and your answers to
            the application questions.
          </li>
          <li>
            <strong>Optional details:</strong> preferred name, ethnicity, gender, LinkedIn, and
            X. Leave these blank if you prefer.
          </li>
          <li>
            <strong>Your choices:</strong> whether you agree to share your resume with sponsors,
            and your answers to the MLH agreements.
          </li>
          <li>
            <strong>Technical data:</strong> sign-in cookies that keep you logged in, and
            aggregate, cookieless page analytics.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="3. How we use it">
        <LegalList>
          <li>To review applications and choose participants.</li>
          <li>
            To run the event: check-in, food planning, T-shirts, team formation, judging, and
            prizes.
          </li>
          <li>
            To email you about your application and the event, and to call or text you during
            the event if we need to reach you urgently.
          </li>
          <li>
            To understand who CxC reaches, using demographic answers in aggregate only, never to
            decide on an individual application.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="4. Who we share it with">
        <p>We never sell your information. We share it only as follows:</p>
        <LegalList>
          <li>
            <strong>Major League Hacking (MLH):</strong> CxC is an MLH member event. With your
            agreement on the application, we share your application information with MLH for
            event administration, ranking, and MLH administration, as described in the{" "}
            <a href={MLH_POLICY_LINKS.privacyPolicy} target="_blank" rel="noopener noreferrer">
              MLH Privacy Policy
            </a>
            .
          </li>
          <li>
            <strong>Sponsors:</strong> only if you tick the resume consent box. We then share
            your resume, and the name and education details that go with it, with event sponsors
            for recruiting. If you don&rsquo;t tick it, sponsors never see your resume.
          </li>
          <li>
            <strong>Service providers</strong> that run the site for us under their own privacy
            and security terms: Vercel (hosting and analytics), Neon (database, sign-in, and
            file storage), and Resend (email).
          </li>
          <li>
            <strong>When the law requires it,</strong> or to protect the safety of participants.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="5. How long we keep it">
        <p>
          We keep application information for up to one year after the event, to run it and plan
          future CxC events, then delete it. We delete resumes sooner if you withdraw your
          sponsor consent (see below). Information already shared with MLH or sponsors is kept
          under their own policies.
        </p>
      </LegalSection>

      <LegalSection title="6. Your choices">
        <LegalList>
          <li>You can edit your application until you submit it.</li>
          <li>
            Email {contact} to see the information we hold about you, correct it, delete your
            account and application, or withdraw your sponsor consent. Withdrawing consent stops
            future sharing; it can&rsquo;t recall a resume sponsors already received.
          </li>
          <li>
            MLH emails are optional, and you can unsubscribe from them at any time through the
            link in each email.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="7. Security">
        <p>
          Your information is stored with our service providers, protected by access controls
          that limit each applicant to their own application and organizers to what they need to
          run the event. No system is perfectly secure, so please use a strong password.
        </p>
      </LegalSection>

      <LegalSection title="8. Changes and contact">
        <p>
          If we change this policy, we&rsquo;ll update the date above and tell applicants by
          email about any significant change. Questions or requests: {contact}.
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
