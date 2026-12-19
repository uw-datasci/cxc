import Image from "next/image";
import type { CSSProperties } from "react";
import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr";

import { SectionBar } from "@/components/ui/section-bar";
import { cn } from "@/lib/utils";

import { StatCounter } from "./StatCounter";

interface AccentHeadingProps {
  children: React.ReactNode;
  className?: string;
}

interface Photo {
  src: string;
  alt: string;
}

interface Stat {
  value: number;
  prefix?: string;
  suffix?: string;
  label: string;
}

// Figma MAIN frame coordinates. In Figma the lower collage runs y=2112 to y=3736 at 1280
// wide, about two screens. It is tightened to about 1.5 screens (1280 x 1248) by trimming the
// top margin and lifting the middle and bottom groups to close the gaps between them.
const STAGE_W = 1280;
const STAGE_TOP = 2152;
const STAGE_H = 1248;

/** How far each group of the collage is lifted from its Figma y. */
const LIFT = { middle: 150, bottom: 300 } as const;

function place(
  x: number,
  y: number,
  w: number,
  h?: number,
  group?: keyof typeof LIFT
): CSSProperties {
  const top = y - STAGE_TOP - (group ? LIFT[group] : 0);
  return {
    left: `${(x / STAGE_W) * 100}%`,
    top: `${(top / STAGE_H) * 100}%`,
    width: `${(w / STAGE_W) * 100}%`,
    ...(h === undefined ? {} : { height: `${(h / STAGE_H) * 100}%` }),
  };
}

const ABOUT_COPY =
  "Join us for the 6th year of Waterloo\u2019s largest student-run AI hackathon! We are a " +
  "beginner-friendly AI hackathon that brings together students and companies to build " +
  "projects that solve real-world problems. Join us again this year for a weekend of " +
  "hacking and fun!";

const BELONG_COPY =
  "Meet a community of like-minded hackers, network with our company sponsors and judges, " +
  "and build the project you\u2019ve always been dreaming of. With AI at the forefront of " +
  "the world recently, CxC is the perfect place for veterans and fledgling hackers to get " +
  "started!";

const PHOTOS = {
  judging: {
    src: "/home/about-judging.webp",
    alt: "Four hackers holding up CxC stickers",
  },
  food: {
    src: "/home/about-food.webp",
    alt: "CxC organizers posing beside the catered food tables",
  },
  gamesNight: {
    src: "/home/about-games-night.webp",
    alt: "Hackers playing a round of cards at the CxC games night",
  },
  ceremony: {
    src: "/home/about-ceremony.webp",
    alt: "Hackers with laptops watching the ceremony in a lecture hall",
  },
} as const satisfies Record<string, Photo>;

// About 31% of the stage, which is the full viewport below lg and capped by height above it.
const STAGE_PHOTO_SIZES = "(min-width: 640px) 32vw, 100vw";

const STATS: Stat[] = [
  { value: 300, suffix: "+", label: "Participants" },
  { value: 20000, prefix: "$", label: "In prizes" },
  { value: 10, suffix: "+", label: "Collaborating companies" },
];

export function AboutSection() {
  return (
    <section id="about" className="relative scroll-mt-8 overflow-hidden py-10">
      {/* First screen: the bar, the intro and the upper terrain. On desktop it is exactly one
          screen tall (with the section's top padding) and the terrain takes what is left. */}
      <div className="relative lg:flex lg:h-[calc(100svh-2.5rem)] lg:flex-col">
        <GridBackdrop />
        <HudMarkers />

        <div className="relative shrink-0">
          <SectionBar number="01" title="About us" />
        </div>

        <div className="relative mx-auto w-full max-w-7xl shrink-0 px-6 pt-16 sm:px-10 lg:pt-[clamp(1.5rem,6svh,4rem)]">
          <div className="ml-auto max-w-2xl text-right">
            <AccentHeading className="flex-row-reverse">A fresh new start</AccentHeading>
            <p className="mt-6 ml-auto max-w-133.5 font-mono text-base leading-snug sm:text-lg md:text-xl lg:mt-[clamp(0.75rem,2.5svh,1.5rem)] lg:text-[clamp(1rem,2.2svh,1.25rem)]">
              Since last year&rsquo;s iteration of CxC, we&rsquo;ve decided to switch things up
              and pivot to a full in-person weekend experience. Hackers who are familiar with
              past CxCs can enjoy a change of pace with an eventful weekend of in-person
              connections, workshops, sponsor networking events, and activities!
            </p>
          </div>
        </div>

        {/* Crops from the bottom on short screens: the ridge line stays, and the dark base
            runs on into the stats band below. */}
        <div aria-hidden className="relative mt-4 lg:min-h-40 lg:flex-1">
          <div className="relative w-[106.64%] translate-x-[-2.66%] lg:h-full">
            <Image
              src="/home/about-terrain.svg"
              alt=""
              width={1365}
              height={467}
              className="w-full select-none lg:h-full lg:object-cover lg:object-top"
              draggable={false}
              priority
            />
          </div>
        </div>
      </div>

      <figure className="relative">
        <div
          className="relative -mt-2 pt-10 pb-16"
          style={{
            background:
              "linear-gradient(180deg, #1C1B1B 50.28%, rgba(29,28,28,0.77) 67.31%, rgba(31,30,31,0.43) 84.13%, rgba(0,0,0,0) 100%)",
          }}
        >
          <dl className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-6 text-background sm:grid-cols-3 sm:gap-6 sm:px-16">
            {STATS.map((stat) => (
              <div key={stat.label} className="flex flex-col items-center gap-4 text-center">
                <dt className="sr-only">{stat.label}</dt>
                <dd className="flex flex-col items-center gap-4">
                  <span className="text-4xl leading-none font-bold sm:text-6xl md:text-8xl">
                    <StatCounter value={stat.value} prefix={stat.prefix} suffix={stat.suffix} />
                  </span>
                  <span aria-hidden className="text-base leading-tight sm:text-xl md:text-2xl">
                    {stat.label}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </figure>

      <LowerCollageMobile />

      {/* About 1.5 screens tall on desktop: the stage keeps its ratio and narrows on wide,
          short screens rather than growing past that. */}
      <div className="@container relative mx-auto hidden aspect-1280/1248 w-full overflow-hidden sm:block lg:w-[min(100%,calc(150svh*1280/1248))]">
        <GridBackdrop style={place(-2, 2112, 1079, 628)} />

        {/* Frame 200: Figma's 180deg rotation plus a vertical flip is a horizontal mirror. */}
        <TerrainPiece
          src="/home/about-terrain.svg"
          width={1365}
          height={467}
          className="-scale-x-100"
          style={place(350, 2331, 1365, 467)}
        />

        <GridBackdrop style={place(294, 3033, 1079, 703, "bottom")} />

        <div className="absolute" style={place(100, 2193, 480)}>
          <AccentHeading className="text-[clamp(1rem,2.81cqw,2.25rem)]">
            About CxC
          </AccentHeading>
        </div>

        <p
          className="absolute font-mono text-[clamp(0.6875rem,1.72cqw,1.375rem)] leading-snug"
          style={place(100, 2277, 534)}
        >
          {ABOUT_COPY}
        </p>

        <div className="absolute" style={place(694, 3360, 480, undefined, "bottom")}>
          <AccentHeading className="flex-row-reverse justify-start text-[clamp(1rem,2.81cqw,2.25rem)]">
            You belong here
          </AccentHeading>
        </div>

        <p
          className="absolute text-right font-mono text-[clamp(0.6875rem,1.72cqw,1.375rem)] leading-snug"
          style={place(591, 3444, 585, undefined, "bottom")}
        >
          {BELONG_COPY}
        </p>

        {/* Group 96: Figma reports it by its rotated bbox, so it is placed from that centre. */}
        <TerrainPiece
          src="/home/about-terrain-lower-b.svg"
          width={921}
          height={550}
          className="rotate-[-9.25deg]"
          style={place(-108.83, 2739.48, 921.46, 549.84, "middle")}
        />

        <AboutPhoto
          photo={PHOTOS.ceremony}
          sizes={STAGE_PHOTO_SIZES}
          style={place(108, 3356, 392, 299.78, "bottom")}
        />
        <AboutPhoto
          photo={PHOTOS.judging}
          sizes={STAGE_PHOTO_SIZES}
          style={place(800, 2207, 392, 299.78)}
        />
        <AboutPhoto
          photo={PHOTOS.food}
          sizes={STAGE_PHOTO_SIZES}
          style={place(109, 2701.7, 395, 302.07, "middle")}
        />
        <AboutPhoto
          photo={PHOTOS.gamesNight}
          sizes="(min-width: 640px) 25vw, 100vw"
          style={place(429, 2847, 317.46, 242.78, "middle")}
        />

        <Chevrons style={place(779, 2851, 424, 59.81, "middle")} />
      </div>
    </section>
  );
}

/**
 * The phone layout for everything below the stats band. The desktop collage is one
 * fixed-aspect stage of absolutely placed Figma coordinates, which only reads as a
 * composition at that width, so phones get a stacked flow instead, without the two
 * landmasses. Both draw their copy from the same constants, and each is
 * `display: none` at the other's widths, so only one reaches the accessibility tree.
 */
function LowerCollageMobile() {
  return (
    <div className="flex flex-col gap-10 px-6 sm:hidden">
      <div>
        <AccentHeading className="text-header-small">About CxC</AccentHeading>
        <p className="mt-4 font-mono text-sm leading-snug">{ABOUT_COPY}</p>
      </div>

      <AboutPhoto photo={PHOTOS.judging} sizes="100vw" className="relative aspect-4/3 w-full" />

      <div className="flex gap-4">
        <AboutPhoto photo={PHOTOS.food} sizes="50vw" className="relative aspect-4/3 w-1/2" />
        <AboutPhoto
          photo={PHOTOS.gamesNight}
          sizes="50vw"
          className="relative aspect-4/3 w-1/2"
        />
      </div>

      <Chevrons className="relative mx-auto w-1/2" />

      <div>
        <AccentHeading className="text-header-small">You belong here</AccentHeading>
        <p className="mt-4 font-mono text-sm leading-snug">{BELONG_COPY}</p>
      </div>

      <AboutPhoto
        photo={PHOTOS.ceremony}
        sizes="100vw"
        className="relative aspect-4/3 w-full"
      />
    </div>
  );
}

interface DecorProps {
  className?: string;
  style?: CSSProperties;
}

function GridBackdrop({ className, style }: Readonly<DecorProps>) {
  return (
    <div
      aria-hidden
      style={style}
      className={cn(
        "pointer-events-none absolute bg-[url('/home/about-grid.svg')] bg-size-[86.93px_86.93px] bg-repeat",
        !className && !style && "top-0 left-[4.5%] h-[83%] w-[88.8%]",
        className
      )}
    />
  );
}

// Figma `Group 56`, as fractions of the 1280 x 1121 block above the stats band.
function HudMarkers() {
  const squares = [
    { left: "29%", top: "11.7%" },
    { left: "41.9%", top: "40.3%" },
    { left: "8.3%", top: "32.4%" },
  ];

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden sm:block">
      {squares.map((pos) => (
        <span
          key={`${pos.left}-${pos.top}`}
          style={pos}
          className="absolute size-[0.7%] min-h-2 min-w-2 border-2 border-primary"
        />
      ))}
      <span
        style={{ left: "7.97%", top: "13.6%", height: "16.2%" }}
        className="absolute w-px bg-foreground"
      />
      <span
        style={{ left: "12.8%", top: "32.9%", width: "4%" }}
        className="absolute h-px bg-foreground"
      />
      <span
        style={{ left: "53.5%", top: "40.7%", width: "11%" }}
        className="absolute h-px bg-foreground"
      />
    </div>
  );
}

function AccentHeading({ children, className }: Readonly<AccentHeadingProps>) {
  return (
    <h2 className={cn("flex items-center gap-5 text-header-main", className)}>
      <CaretRightIcon aria-hidden weight="fill" className="h-4 w-2 shrink-0 text-primary" />
      <span className="font-bold text-primary uppercase">{children}</span>
    </h2>
  );
}

interface TerrainPieceProps extends DecorProps {
  src: string;
  width: number;
  height: number;
}

function TerrainPiece({ src, width, height, className, style }: Readonly<TerrainPieceProps>) {
  return (
    <Image
      src={src}
      alt=""
      width={width}
      height={height}
      draggable={false}
      style={style}
      className={cn("absolute max-w-none select-none", className)}
    />
  );
}

// Figma `Frame 148`: 424 x 59.81, three chevrons 140.89 wide at 141.55 pitch.
function Chevrons({ className, style }: Readonly<DecorProps>) {
  const SHADES = ["text-dark-blue", "text-primary", "text-primary/55"];

  return (
    <svg
      aria-hidden
      viewBox="0 0 424 59.81"
      style={style}
      className={cn("absolute", className)}
      fill="none"
      preserveAspectRatio="xMidYMid meet"
    >
      {SHADES.map((shade, i) => (
        <path
          key={shade}
          transform={`translate(${i * 141.55} 0)`}
          d="M140.89 0 70.45 29.9l70.44 29.91H70.45L0 29.9 70.45 0z"
          className={shade}
          fill="currentColor"
        />
      ))}
    </svg>
  );
}

interface AboutPhotoProps extends DecorProps {
  photo: Photo;
  sizes: string;
}

// A field photo in the site's drawing language: greyscale until hovered (or tapped, via the
// hidden checkbox, on touch screens), framed by viewfinder corners over an offset BLUE block,
// and uncovered by a BLUE wipe as it scrolls into view. The frames are close to 4:3; wider
// shots are cropped to fit from the centre.
function AboutPhoto({ photo, sizes, className, style }: Readonly<AboutPhotoProps>) {
  return (
    <figure style={style} className={cn("group absolute", className)}>
      <span aria-hidden className="absolute inset-0 translate-2.5 bg-primary" />

      <label className="relative block size-full cursor-pointer overflow-hidden bg-muted has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
        <input
          type="checkbox"
          className="peer sr-only"
          aria-label={`Show in colour: ${photo.alt}`}
        />
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes={sizes}
          quality={85}
          className="object-cover contrast-110 grayscale transition-[filter] duration-500 group-hover:grayscale-0 peer-checked:grayscale-0 motion-reduce:transition-none"
        />
      </label>

      <ViewfinderCorners />

      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 hidden origin-right animate-photo-wipe bg-primary motion-safe:supports-[animation-timeline:view()]:block"
      />
    </figure>
  );
}

const CORNERS = [
  "-top-2 -left-2 border-t-2 border-l-2",
  "-top-2 -right-2 border-t-2 border-r-2",
  "-bottom-2 -left-2 border-b-2 border-l-2",
  "-right-2 -bottom-2 border-r-2 border-b-2",
];

function ViewfinderCorners() {
  return (
    <>
      {CORNERS.map((corner) => (
        <span
          key={corner}
          aria-hidden
          className={cn("pointer-events-none absolute size-3 border-foreground", corner)}
        />
      ))}
      <span
        aria-hidden
        className="pointer-events-none absolute -top-5 left-3 size-2 border-2 border-primary"
      />
    </>
  );
}
