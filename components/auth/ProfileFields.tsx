import type { ReactNode } from "react";

import { PortalTextField } from "@/components/portal/PortalTextField";

/** The fields of Step 1, by their form `name`. */
export type ProfileField =
  "firstName" | "lastName" | "preferredName" | "email" | "password" | "confirmPassword";

export type ProfileFieldErrors = Partial<Record<ProfileField, string>>;

/** Server-side cap on name fields (`MAX_SHORT_LENGTH` in applications.validation). */
const MAX_NAME_LENGTH = 200;

/**
 * The "Your details" and "Account details" groups of Step 1 (Figma "Frame 220" and
 * "Frame 228"): two columns from `sm` up, one on phones.
 *
 * Presentational only. {@link SignUpForm} owns submission; `/verify-email` renders these
 * disabled behind its dialog, as the Figma frames do.
 */
export function ProfileFields({
  errors = {},
  disabled,
}: {
  errors?: ProfileFieldErrors;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-col gap-10 lg:gap-7.25">
      <FieldGroup legend="Your details">
        <PortalTextField
          id="firstName"
          label="First name"
          autoComplete="given-name"
          required
          maxLength={MAX_NAME_LENGTH}
          error={errors.firstName}
          disabled={disabled}
        />
        <PortalTextField
          id="lastName"
          label="Last name"
          autoComplete="family-name"
          required
          maxLength={MAX_NAME_LENGTH}
          error={errors.lastName}
          disabled={disabled}
        />
        <PortalTextField
          id="preferredName"
          label="Preferred name"
          autoComplete="nickname"
          maxLength={MAX_NAME_LENGTH}
          error={errors.preferredName}
          disabled={disabled}
        />
      </FieldGroup>

      <FieldGroup legend="Account details">
        <PortalTextField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          error={errors.email}
          disabled={disabled}
          className="sm:col-span-2"
        />
        <PortalTextField
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          error={errors.password}
          disabled={disabled}
        />
        <PortalTextField
          id="confirmPassword"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          required
          error={errors.confirmPassword}
          disabled={disabled}
        />
      </FieldGroup>
    </div>
  );
}

function FieldGroup({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-4 text-header-small text-dark-grey">{legend}</legend>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}
