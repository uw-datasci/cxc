import Image from "next/image";

import { SectionBar } from "@/components/ui/section-bar";
import { cn } from "@/lib/utils";

import { ProjectsCarousel } from "./ProjectsCarousel";

export function ProjectsSection() {
  return (
    <section
      id="projects"
      className="relative scroll-mt-8 overflow-hidden py-10 lg:flex lg:h-svh lg:flex-col"
    >
      <div className="relative shrink-0">
        <SectionBar number="02" title="Projects" />
      </div>

      {/* Below lg the stage takes a ratio; on desktop it takes whatever the screen has left
          under the bar, so the whole section is one screen tall. */}
      <div className="@container-size relative mx-auto mt-8 aspect-square w-full max-w-7xl sm:aspect-16/10 lg:mt-[clamp(1rem,3svh,2rem)] lg:aspect-auto lg:min-h-0 lg:flex-1">
        <Image
          src="/home/projects-radar.svg"
          alt=""
          width={464}
          height={520}
          draggable={false}
          className="absolute top-[8%] right-[calc((100%-100vw)/2)] z-0 hidden w-[min(36.25cqw,72cqh)] max-w-none select-none sm:block"
        />

        <Image
          src="/home/projects-terrain.svg"
          alt=""
          width={543}
          height={1344}
          draggable={false}
          className="absolute top-0 right-[calc((100%-100vw)/2)] z-1 hidden w-[min(42.42cqw,84cqh)] max-w-none select-none sm:block"
        />

        <HudMarkers />

        <Stripes className="absolute top-0 right-[12%] z-20 w-[30%]" />
        <Stripes className="absolute bottom-[3%] left-[3%] z-20 hidden w-[24%] lg:block" />

        <ProjectsCarousel className="absolute inset-0 z-30" />
      </div>
    </section>
  );
}

function HudMarkers() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-10 hidden sm:block">
      <span className="absolute top-[27.65%] left-[55.78%] size-2.25 border-2 border-primary" />
      <span className="absolute top-[27.65%] left-[67.34%] size-2.25 border-2 border-primary" />
      <span className="absolute top-[16.58%] left-[80.86%] size-2.25 border-2 border-primary" />
      <span className="absolute top-[17.38%] left-[63.28%] size-2.25 border-2 border-primary" />
      <span className="absolute top-[85.6%] left-[27.6%] size-2.25 border-2 border-primary" />
      <span className="absolute top-[27.99%] left-[57.89%] h-px w-[6.64%] bg-foreground" />
      <span className="absolute top-[86.1%] left-[3%] h-px w-[24%] bg-foreground" />
      <span className="absolute top-[6.58%] left-[81.17%] h-[9.46%] w-px bg-foreground" />
    </div>
  );
}

function Stripes({ className }: Readonly<{ className?: string }>) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 520 52"
      className={cn("h-auto text-dark-grey", className)}
      fill="none"
      preserveAspectRatio="xMidYMid meet"
    >
      {Array.from({ length: 8 }, (_, i) => (
        <path
          key={i}
          d="M26 0h26L26 52H0z"
          transform={`translate(${i * 65} 0)`}
          fill="currentColor"
        />
      ))}
    </svg>
  );
}
