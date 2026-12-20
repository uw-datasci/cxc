import Image from "next/image";
import Link from "next/link";

import { ROLE_LABEL } from "@/lib/auth/roles";
import { staffNavFor } from "@/lib/staff/nav";
import type { AuthContext } from "@/types/auth";

import { StaffMobileNav } from "./StaffMobileNav";
import { StaffNav } from "./StaffNav";

type StaffShellProps = {
  auth: AuthContext;
  children: React.ReactNode;
};

/** One shell for every staff page; the nav shows only what the caller's role can open. */
export function StaffShell({ auth, children }: StaffShellProps) {
  const groups = staffNavFor(auth.role);
  const footer = <StaffFooter auth={auth} />;

  return (
    <div className="flex min-h-dvh bg-background">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-8 overflow-y-auto border-r border-border bg-card p-4 lg:flex">
        <StaffBrand />
        <StaffNav groups={groups} />
        <div className="mt-auto">{footer}</div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-card px-4 lg:hidden">
          <StaffBrand />
          <StaffMobileNav groups={groups} footer={footer} />
        </header>
        <main className="flex-1 px-4 py-6 sm:px-8 lg:py-10">{children}</main>
      </div>
    </div>
  );
}

function StaffBrand() {
  return (
    <Link href="/" aria-label="CxC home" className="flex items-center gap-3">
      <Image src="/home/cxc-logo.svg" alt="" width={64} height={19} className="brightness-0" />
      <span className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
        Staff portal
      </span>
    </Link>
  );
}

function StaffFooter({ auth }: { auth: AuthContext }) {
  return (
    <div className="flex flex-col gap-2 border-t border-border pt-4">
      <span className="truncate font-bold">{auth.name?.trim() || auth.email}</span>
      <span className="truncate font-mono text-xs text-muted-foreground">{auth.email}</span>
      <span className="w-fit bg-primary px-2 py-0.5 font-mono text-xs tracking-widest text-primary-foreground uppercase">
        {ROLE_LABEL[auth.role]}
      </span>
      <Link
        href="/"
        className="font-mono text-xs tracking-widest text-muted-foreground uppercase hover:text-primary"
      >
        [Back to site]
      </Link>
    </div>
  );
}
