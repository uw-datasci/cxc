import { GreyscaleImage } from "@/components/ui/greyscale-image";
import { SectionBar } from "@/components/ui/section-bar";
import { SPONSOR_TIERS, type Sponsor, type SponsorTier } from "@/lib/constants/sponsors";
import { cn } from "@/lib/utils";

export function SponsorsSection() {
  return (
    <section id="sponsors" className="relative scroll-mt-8 overflow-hidden py-10 lg:min-h-svh">
      <HudMarkers />

      <SectionBar number="03" title="Our sponsors" className="relative" />
      {/* On desktop the width follows the screen's height, so all the tiers fit one screen.
          The caps keep the cards clear of the vertical hairline. */}
      <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-16 px-6 pt-14 sm:px-10 lg:w-[min(84%,67rem,max(145svh-28rem,40rem))] lg:gap-[clamp(0.75rem,2.4svh,4.5rem)] lg:px-0 lg:pt-[clamp(0.75rem,2.4svh,3.5rem)]">
        {SPONSOR_TIERS.map((tier) => (
          <TierBlock key={tier.id} tier={tier} />
        ))}
      </div>

      <p className="relative mx-auto mt-16 max-w-7xl px-6 text-center font-mono text-xs uppercase sm:px-10 sm:text-xl lg:mt-[clamp(0.75rem,2.4svh,4rem)] lg:text-[clamp(0.875rem,2.2svh,1.25rem)]">
        Want to become a sponsor?{" "}
        <a
          href="mailto:outreach@uwdatascience.ca"
          className="text-primary underline underline-offset-4 hover:text-dark-blue focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          Contact Us
        </a>
      </p>
    </section>
  );
}

interface TierBlockProps {
  tier: SponsorTier;
}

function TierBlock({ tier }: Readonly<TierBlockProps>) {
  return (
    <div className="flex flex-col items-center gap-4 lg:gap-[clamp(0.25rem,0.8svh,1rem)]">
      <h3
        className="bg-clip-text text-center font-mono text-base font-bold text-transparent uppercase sm:text-2xl md:text-3xl lg:text-[clamp(1rem,2.3svh,1.875rem)]"
        style={{ backgroundImage: tier.gradient }}
      >
        {tier.label}
      </h3>

      <ul
        className={cn(
          "flex flex-wrap justify-center gap-x-3 gap-y-6 sm:justify-evenly sm:gap-x-0 sm:gap-y-9 md:justify-center md:gap-x-[2%] lg:gap-y-[clamp(0.75rem,2svh,2.25rem)]",
          tier.row
        )}
      >
        {tier.sponsors.map((sponsor) => (
          <li key={sponsor.name} className={tier.tile}>
            <SponsorTile sponsor={sponsor} className={tier.aspect} />
          </li>
        ))}
      </ul>
    </div>
  );
}

interface SponsorTileProps {
  sponsor: Sponsor;
  className?: string;
}

function SponsorTile({ sponsor, className }: Readonly<SponsorTileProps>) {
  return (
    <a
      href={sponsor.href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "group relative block w-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        className
      )}
    >
      <span
        aria-hidden
        className="absolute top-0 left-0 h-1/4 w-1/5 border-t-2 border-l-2 border-primary group-hover:border-dark-blue"
      />
      <span
        aria-hidden
        className="absolute right-0 bottom-0 h-1/4 w-1/5 border-r-2 border-b-2 border-primary group-hover:border-dark-blue"
      />
      <div className="absolute inset-1.5 bg-card sm:inset-2.5">
        {sponsor.logo ? (
          <div className="absolute inset-[12%]">
            <GreyscaleImage
              colourOnMobile
              src={sponsor.logo}
              alt={`${sponsor.name} (opens in a new tab)`}
              fill
              sizes="(min-width: 1024px) 40vw, 90vw"
              className="object-contain"
            />
          </div>
        ) : (
          <div className="@container flex h-full items-center justify-center text-center">
            <span className="font-mono text-[10cqw] leading-tight font-bold uppercase">
              {sponsor.name}
              <span className="sr-only"> (opens in a new tab)</span>
            </span>
          </div>
        )}
      </div>
    </a>
  );
}

function HudMarkers() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden sm:block">
      <div className="relative mx-auto h-full w-full max-w-7xl">
        <span className="absolute top-[9.8%] left-[91.5%] size-2.25 border-2 border-primary" />
        <span className="absolute top-[10.1%] left-[84.2%] h-px w-[6.6%] bg-foreground" />
        <span className="absolute top-[11.2%] left-[91.9%] h-[21.4%] w-px bg-foreground md:max-lg:hidden" />
        <span className="absolute top-[91.6%] left-[8.2%] h-[5.7%] w-px bg-foreground" />
        <span className="absolute top-[97.8%] left-[7.8%] size-2.25 border-2 border-primary" />
        <span className="absolute top-[98.9%] left-[7.8%] size-2.25 border-2 border-primary" />
      </div>
    </div>
  );
}
