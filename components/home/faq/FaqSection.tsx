import Image from "next/image";

import { SectionBar } from "@/components/ui/section-bar";

import { FaqAccordion } from "./FaqAccordion";

export function FaqSection() {
  return (
    <section
      id="faq"
      className="relative overflow-hidden py-10 lg:flex lg:min-h-svh lg:flex-col lg:py-[clamp(1.25rem,4svh,2.5rem)]"
    >
      <div className="shrink-0">
        <SectionBar
          title="FREQUENTLY ASKED"
          titleClassName="text-header-sub sm:text-header-main"
        />
      </div>

      {/* On desktop the questions fit one screen while they are all closed. */}
      <div className="relative mt-28 lg:mt-[clamp(0.75rem,2.5svh,3rem)] lg:flex-1">
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 left-0 hidden h-[calc(100svh_-_2*clamp(1.25rem,4svh,2.5rem)_-_4.5rem_-_clamp(0.75rem,2.5svh,3rem))] w-[55%] lg:block"
        >
          <div className="absolute inset-0 origin-top-left -translate-y-4 scale-[0.92]">
            <Image src="/home/grid.svg" alt="" fill className="object-contain object-left" />
          </div>
          <Image
            src="/home/faq-terrain.svg"
            alt=""
            fill
            className="object-contain object-left"
          />
        </div>

        <div className="relative mx-auto max-w-7xl px-6">
          <div className="mt-4 flex flex-col items-center gap-20 md:gap-24 lg:mt-0 lg:ml-auto lg:w-160 lg:gap-[clamp(0.75rem,3svh,6rem)]">
            <FaqAccordion />
            <div className="flex flex-col items-center gap-20 pb-36 md:gap-26 lg:gap-[clamp(0.75rem,3svh,6.5rem)] lg:pb-0">
              <p className="font-mono text-base leading-relaxed lg:text-[clamp(0.8125rem,1.9svh,1rem)]">
                Have more questions? Feel free to reach out to us at{" "}
                <a
                  href="mailto:contact@uwdatascience.ca"
                  className="text-primary underline underline-offset-2"
                >
                  contact@uwdatascience.ca
                </a>{" "}
                or in the discord with any questions.
              </p>

              <Image
                src="/home/stripes.svg"
                alt=""
                width={600}
                height={37}
                className="h-auto w-150 lg:w-[clamp(20rem,55svh,37.5rem)]"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
