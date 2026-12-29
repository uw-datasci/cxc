import Image from "next/image";
import Link from "next/link";

import { PortalMobileTerrain } from "@/components/portal/PortalMobileTerrain";
import { PortalShell } from "@/components/portal/PortalShell";
import { Button } from "@/components/ui/button";
import { DASHBOARD_PATH } from "@/lib/constants/application-form";

/**
 * "Application submitted!" confirmation (Figma CxC W27 mobile "Submission confirmation"
 * 1355:37706). Laid out like {@link WelcomeScreen}: centred over a terrain strip on mobile,
 * bottom-aligned in the right column on desktop.
 */
export function SubmittedScreen() {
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

          <h1 className="mt-14 text-5xl leading-tight font-normal text-dark-grey lg:mt-14.75 lg:text-6xl lg:font-bold">
            Application submitted!
          </h1>
          <p className="mt-4 text-lg text-muted-foreground lg:mt-3 lg:text-xl">
            Thank you for submitting your application, acceptance decisions will be released
            soon.
          </p>

          <Button
            asChild
            className="mt-7.25 h-14 w-full text-base lg:mt-8 lg:h-16 lg:w-99.75 lg:text-xl"
          >
            <Link href={DASHBOARD_PATH}>Go to dashboard</Link>
          </Button>
        </div>
      </main>
      <PortalMobileTerrain className="lg:hidden" />
    </PortalShell>
  );
}
