import type { Metadata } from "next";
import Link from "next/link";

import { LegalDocument, LegalList, LegalSection } from "@/components/legal/LegalDocument";
import { LEGAL_CONTACT_EMAIL, LEGAL_ROUTES, MLH_POLICY_LINKS } from "@/lib/constants/legal";

export const metadata: Metadata = { title: "Terms" };

// TODO: have a UW Data Science Club exec review these terms before launch. They are a draft,
// not legal advice.

/** CxC's participation terms; the MLH policies are part of them by reference. */
export default function TermsPage() {
  const external = { target: "_blank", rel: "noopener noreferrer" } as const;

  return (
    <LegalDocument
      title="Terms"
      intro={
        <p>
          These terms apply when you create a CxC account, apply, or take part in CxC, a data
          science competition run by the University of Waterloo Data Science Club
          (&ldquo;UWDSC&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;). By applying, you agree to
          them and to our <Link href={LEGAL_ROUTES.privacy}>Privacy Policy</Link>.
        </p>
      }
    >
      <LegalSection title="1. MLH policies">
        <p>
          CxC is a Major League Hacking (MLH) member event. These MLH policies are part of these
          terms, and you agree to them when you apply:
        </p>
        <LegalList>
          <li>
            <a href={MLH_POLICY_LINKS.codeOfConduct} {...external}>
              MLH Code of Conduct
            </a>
          </li>
          <li>
            <a href={MLH_POLICY_LINKS.contestTerms} {...external}>
              MLH Contest Terms and Conditions
            </a>
          </li>
          <li>
            <a href={MLH_POLICY_LINKS.privacyPolicy} {...external}>
              MLH Privacy Policy
            </a>
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="2. Applying">
        <LegalList>
          <li>The information in your application must be true and your own.</li>
          <li>One account and one application per person.</li>
          <li>
            Applying doesn&rsquo;t guarantee a spot. We choose participants at our discretion,
            and our decisions are final.
          </li>
          <li>
            Your application answers and project work must be your own (or your team&rsquo;s).
            Disclose any AI tools you use where the event rules ask you to.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="3. Conduct">
        <p>
          Treat everyone at CxC with respect. We may refuse, remove, or disqualify anyone who
          breaks the MLH Code of Conduct, these terms, or event or venue rules, or who puts
          others at risk, without refund of any kind. Report a concern to any organizer or at{" "}
          <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a>.
        </p>
      </LegalSection>

      <LegalSection title="4. Your projects">
        <p>
          You and your team own what you build at CxC. By submitting a project, you let us show
          its name, description, demo, and your team&rsquo;s names on our site and social media
          to showcase the event. A sponsor prize may come with its own terms, which we&rsquo;ll
          share before you enter for it.
        </p>
      </LegalSection>

      <LegalSection title="5. Photos and video">
        <p>
          We take photos and video at CxC. By attending, you agree that we may use images in
          which you appear to promote CxC and UWDSC. Tell an organizer at check-in if you would
          rather not be photographed, and we&rsquo;ll do our best to respect that.
        </p>
      </LegalSection>

      <LegalSection title="6. Prizes">
        <p>
          Prizes are awarded by the judges under the event rules and the MLH Contest Terms and
          Conditions. Winners are responsible for any taxes, and prizes can&rsquo;t be exchanged
          unless the prize sponsor allows it.
        </p>
      </LegalSection>

      <LegalSection title="7. Liability">
        <p>
          You take part at your own risk and are responsible for your belongings. To the extent
          the law allows, UWDSC, its organizers, and the University of Waterloo aren&rsquo;t
          liable for any loss, injury, or damage from taking part in CxC. We may change the
          schedule, format, or rules, or cancel the event, if we need to.
        </p>
      </LegalSection>

      <LegalSection title="8. Changes and governing law">
        <p>
          If we change these terms, we&rsquo;ll update the date above and tell applicants by
          email about any significant change. These terms are governed by the laws of Ontario,
          Canada.
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
