import "server-only";

import { Button, Heading, Section, Text } from "@react-email/components";

import { emailBrand, emailColours, emailFonts } from "../email.theme";
import { EmailLayout } from "./email-layout";

type RoleInviteEmailProps = {
  email: string;
  roleLabel: string;
  inviterName: string | null;
};

export function roleInviteSubject(roleLabel: string): string {
  return `You're invited to CxC as ${roleLabel.toLowerCase()}`;
}

const signUpUrl = `${emailBrand.siteUrl}/sign-up`;

function footerNote(email: string): string {
  return `You're receiving this because a CxC organizer invited ${email}.`;
}

function intro(roleLabel: string, inviterName: string | null): string {
  const who = inviterName ?? "The CxC team";
  return `${who} invited you to the CxC site as ${roleLabel.toLowerCase()}.`;
}

/** Plain-text alternative that mirrors {@link RoleInviteEmail}. */
export function roleInviteText({
  email,
  roleLabel,
  inviterName,
}: RoleInviteEmailProps): string {
  return [
    intro(roleLabel, inviterName),
    "",
    `Create an account with ${email}. Once you verify it, the role is yours.`,
    signUpUrl,
    "",
    footerNote(email),
    `${emailBrand.name} · ${emailBrand.organization}`,
  ].join("\n");
}

/** Invite to sign up; the role applies once the invited address is verified. */
export function RoleInviteEmail({ email, roleLabel, inviterName }: RoleInviteEmailProps) {
  return (
    <EmailLayout preview={intro(roleLabel, inviterName)} footerNote={footerNote(email)}>
      <Section style={{ padding: "40px 32px" }}>
        <Text
          style={{
            margin: 0,
            fontFamily: emailFonts.mono,
            fontSize: "12px",
            letterSpacing: "2px",
            textTransform: "uppercase",
          }}
        >
          Invitation
        </Text>
        <Heading
          as="h1"
          style={{
            margin: "20px 0 0",
            fontSize: "36px",
            lineHeight: 1.1,
            fontWeight: 700,
            textTransform: "uppercase",
          }}
        >
          You&apos;re invited.
        </Heading>
        <Text style={{ margin: "16px 0 0", fontSize: "16px", lineHeight: 1.6 }}>
          {intro(roleLabel, inviterName)} Create an account with <strong>{email}</strong>. Once
          you verify it, the role is yours.
        </Text>
        <Button
          href={signUpUrl}
          style={{
            marginTop: "24px",
            padding: "12px 20px",
            backgroundColor: emailColours.primary,
            color: emailColours.card,
            fontFamily: emailFonts.mono,
            fontSize: "13px",
            letterSpacing: "2px",
            textTransform: "uppercase",
          }}
        >
          Create your account
        </Button>
      </Section>
    </EmailLayout>
  );
}
