import type { Role } from "@/lib/auth/roles";
import type { StaffHref } from "@/lib/staff/nav";

import { StaffPageHeader } from "./StaffPageHeader";

type StaffPlaceholderProps = {
  href: StaffHref;
  role: Role;
  summary: string;
  track: string;
};

/** Stand-in for a staff page whose feature track hasn't landed; the track replaces its `page.tsx`. */
export function StaffPlaceholder({ href, role, summary, track }: StaffPlaceholderProps) {
  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <StaffPageHeader href={href} role={role} />
      <div className="flex flex-col gap-3 border border-border bg-card p-6">
        <p className="flex items-center gap-3 font-mono text-xs tracking-widest uppercase">
          <span aria-hidden className="size-2 border-2 border-primary" />
          Not built yet · {track}
        </p>
        <p className="max-w-prose font-mono text-sm leading-relaxed">{summary}</p>
      </div>
    </div>
  );
}
