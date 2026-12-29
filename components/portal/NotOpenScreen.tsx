import Image from "next/image";
import Link from "next/link";

import { PortalMobileTerrain } from "@/components/portal/PortalMobileTerrain";
import { PortalShell } from "@/components/portal/PortalShell";
import { Button } from "@/components/ui/button";
import {
  APPLICATIONS_CLOSED_COPY,
  APPLICATIONS_NOT_OPEN_COPY,
} from "@/lib/constants/application-form";

const COPY = {
  not_open: APPLICATIONS_NOT_OPEN_COPY,
  closed: APPLICATIONS_CLOSED_COPY,
} as const;

/**
 * Shown on the application steps before `clientConfig.launchAt` and, to anyone who didn't
 * submit, once applications have closed. Laid out like {@link SubmittedScreen}: centred over a terrain strip on mobile, bottom-aligned in the
 * right column on desktop.
 */
export function NotOpenScreen({ phase }: Readonly<{ phase: keyof typeof COPY }>) {
  const copy = COPY[phase];

  return (
    <PortalShell wordmark={false} homeLink deadline={false}>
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

          <h1 className="mt-14 text-4xl leading-tight font-normal text-dark-grey lg:mt-14.75 lg:text-5xl lg:font-bold">
            {copy.title}
          </h1>
          <p className="mt-4 text-lg text-muted-foreground lg:mt-3 lg:text-xl">{copy.body}</p>

          <Button
            asChild
            className="mt-7.25 h-14 w-full text-base lg:mt-8 lg:h-16 lg:w-99.75 lg:text-xl"
          >
            <Link href="/">{copy.cta}</Link>
          </Button>
        </div>
      </main>
      <PortalMobileTerrain className="lg:hidden" />
    </PortalShell>
  );
}
