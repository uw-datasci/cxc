import Image from "next/image";
import Link from "next/link";

import { PortalMobileTerrain } from "@/components/portal/PortalMobileTerrain";
import { PortalShell } from "@/components/portal/PortalShell";
import { Button } from "@/components/ui/button";
import { ROLE_LABEL, type Role } from "@/lib/auth/roles";
import { STAFF_APPLY_COPY } from "@/lib/constants/application-form";
import { staffHomeFor } from "@/lib/staff/nav";

type StaffApplyScreenProps = {
  role: Role;
};

/** Shown instead of the application to volunteers and up. Laid out like {@link SubmittedScreen}. */
export function StaffApplyScreen({ role }: StaffApplyScreenProps) {
  const home = staffHomeFor(role) ?? "/";

  return (
    <PortalShell wordmark={false} deadline={false}>
      <main className="flex flex-1 flex-col items-center px-6 pt-21.75 pb-14 lg:items-start lg:justify-end lg:px-11.25 lg:pt-24 lg:pb-11">
        <div className="flex w-full max-w-sm flex-col items-center text-center lg:max-w-181.5 lg:items-start lg:text-left">
          <Image
            src="/portal/cxc-wordmark.svg"
            alt="CxC"
            width={217}
            height={62}
            className="h-15.5 w-54.25 lg:hidden"
          />
          <Image
            src="/portal/cxc-logo.svg"
            alt="CxC"
            width={384}
            height={112}
            className="hidden h-28 w-96 lg:block"
          />

          <p className="mt-14 font-mono text-xs tracking-widest text-muted-foreground uppercase lg:mt-14.75">
            [{ROLE_LABEL[role]}]
          </p>
          <h1 className="mt-2 text-5xl leading-tight font-normal text-dark-grey lg:text-6xl lg:font-bold">
            {STAFF_APPLY_COPY.title}
          </h1>
          <p className="mt-4 text-lg text-muted-foreground lg:mt-3 lg:text-xl">
            {STAFF_APPLY_COPY.body}
          </p>

          <Button
            asChild
            className="mt-7.25 h-14 w-full text-base lg:mt-8 lg:h-16 lg:w-99.75 lg:text-xl"
          >
            <Link href={home}>{STAFF_APPLY_COPY.cta}</Link>
          </Button>
        </div>
      </main>
      <PortalMobileTerrain className="lg:hidden" />
    </PortalShell>
  );
}
