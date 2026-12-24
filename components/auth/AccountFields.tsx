import { PortalTextField } from "@/components/portal/PortalTextField";

export type AccountField = "email" | "password" | "confirmPassword";

export type AccountFieldErrors = Partial<Record<AccountField, string>>;

/**
 * The "Account details" group of Step 0, account creation (Figma "Frame 228"): email across
 * the top, then password and its confirmation side by side from `sm` up. The applicant's
 * names are asked for in Step 1 instead, so Google / GitHub sign-ups answer them too.
 *
 * Presentational only. {@link SignUpForm} owns submission; `/verify-email` renders these
 * disabled behind its dialog, as the Figma frames do.
 */
export function AccountFields({
  errors = {},
  disabled,
}: {
  errors?: AccountFieldErrors;
  disabled?: boolean;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-4 text-header-small text-dark-grey">Account details</legend>
      <div className="grid gap-4 sm:grid-cols-2">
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
      </div>
    </fieldset>
  );
}
