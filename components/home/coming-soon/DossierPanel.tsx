import { WaitlistModal } from "@/components/home/WaitlistModal";
import { ScrambleText } from "@/components/home/ScrambleText";

/**
 * "Coming soon" card that replaces the Figma countdown, styled as a classified file. All of
 * its text decodes from scrambled glyphs on load, top to bottom; the heading keeps glitching.
 */
export function DossierPanel() {
  return (
    <section
      aria-labelledby="coming-soon-heading"
      className="w-full max-w-4xl border border-border bg-card p-6 md:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-sm tracking-widest uppercase">
        <span className="flex items-center gap-3">
          <ScrambleText text="FEBRUARY 2027" delay={300} duration={350} monospace />
        </span>
        <span className="border border-foreground px-2 py-0.5 font-bold">
          <ScrambleText text="[Classified]" delay={350} duration={400} monospace />
        </span>
      </div>

      <h2
        id="coming-soon-heading"
        className="mx-auto my-8 w-fit text-center text-5xl leading-none font-bold text-primary uppercase sm:text-6xl md:my-[clamp(1.25rem,4svh,2.5rem)] md:text-[clamp(3.75rem,10svh,6rem)]"
      >
        <ScrambleText text="Coming soon" delay={400} duration={900} idle />
      </h2>

      <div className="flex flex-col gap-4">
        <p className="flex items-center gap-3 font-mono text-sm tracking-widest uppercase">
          <span aria-hidden className="size-2 shrink-0 border-2 border-primary" />
          <span>
            <ScrambleText
              text="Details will be declassified shortly"
              delay={800}
              duration={700}
              monospace
            />
          </span>
        </p>
        <WaitlistModal />
      </div>

      <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border pt-4 font-mono text-sm tracking-widest">
        <span className="uppercase">
          <ScrambleText
            text="Interested in sponsoring? Contact"
            delay={1000}
            duration={700}
            monospace
          />
        </span>
        <a
          href="mailto:outreach@uwdatascience.ca"
          className="font-bold underline decoration-primary decoration-2 underline-offset-4 outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ScrambleText
            text="outreach@uwdatascience.ca"
            delay={1200}
            duration={600}
            monospace
          />
        </a>
      </p>
    </section>
  );
}
