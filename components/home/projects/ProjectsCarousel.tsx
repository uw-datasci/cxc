"use client";

import Image from "next/image";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import {
  ArrowUpRightIcon,
  CaretLeftIcon,
  CaretRightIcon,
  XIcon,
} from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface Project {
  title: string;
  blurb: string;
  team: string[];
  /** The project's Devpost page. */
  url: string;
  /** Screenshot from that page's gallery. */
  image: string;
  summary: string;
}

interface Slot {
  /** Horizontal shift from the centre, as a percentage of the card's own width. */
  x: number;
  scale: number;
  z: string;
  opacity: number;
}

interface Pending {
  index: number;
  /** Whether to open the card's dialog once it reaches the focus. */
  open: boolean;
}

const PROJECTS: Project[] = [
  {
    title: "CORTEX",
    blurb: "A 3D memory layer, so an AI chat never starts from scratch.",
    team: ["Vibhor Sharma", "Divyam Banga", "Tanay Jagadeesh"],
    url: "https://devpost.com/software/cortex-wtmu3s",
    image: "/home/projects/cortex.jpg",
    summary:
      "Cortex turns past conversations into memory a model can reuse. Hybrid search mixes " +
      "exact matches with meaning-based recall, so it finds both the facts and the related " +
      "ideas, and a Model Context Protocol server feeds what it finds straight into the next " +
      "chat. Every conversation sits in a 3D graph that lights up where a memory lives.",
  },
  {
    title: "Prec0gnition",
    blurb: "Weight prediction-market traders by how often they were right.",
    team: ["Matthew Li", "Thomson Lam", "Henrique Leite", "Luke Blommesteyn"],
    url: "https://devpost.com/software/precognition",
    image: "/home/projects/precognition.jpg",
    summary:
      "Precognition reads trade-level wallet flow from Polymarket and profiles how accurate " +
      "each wallet has been, then infers what the calibrated ones currently believe. It " +
      "reports a single manipulation-aware probability beside the market price, with how " +
      "many trusted wallets drive the signal, how split they are, and an integrity risk flag.",
  },
  {
    title: "Darwin",
    blurb: "Websites used to be static. Now they undergo natural selection.",
    team: ["Jaden Noronha", "Bosco Zhang", "Lawrence Zou"],
    url: "https://devpost.com/software/darwin-anoy9k",
    image: "/home/projects/darwin.jpg",
    summary:
      "Darwin turns a flat web layout into a 3D data visualization. Gemini agents act as " +
      "designers generating A/B variants and as synthetic users browsing them, while a " +
      "PyTorch model predicts the click-through rate of any element from its CSS and its " +
      "position \u2014 months of traffic simulated in seconds, before production code changes.",
  },
  {
    title: "Cough2Care",
    blurb: "From sound to solution.",
    team: ["Nicholas Jiang", "Noah Bradwin", "Shreeya C", "Prisha Patel"],
    url: "https://devpost.com/software/cough2care",
    image: "/home/projects/cough2care.jpg",
    summary:
      "Cough2Care makes any microphone a preliminary respiratory screening tool. A model " +
      "trained on cough recordings reads the acoustic pattern to assess risk and flags who " +
      "may need medical attention, so health workers without diagnostic equipment can " +
      "prioritise cases before a condition worsens.",
  },
  {
    title: "TruthTone++",
    blurb: "Uncover the invisible.",
    team: ["S T", "Aryan V", "Jerry Wu"],
    url: "https://devpost.com/software/truth-tone-js46ea",
    image: "/home/projects/truthtone.jpg",
    summary:
      "TruthTone++ detects deepfaked audio and shows its working. A clip is analysed for the " +
      "patterns an ear misses, then drawn as a 3D fingerprint \u2014 real voices come out " +
      "organic and chaotic, synthetic ones oddly geometric \u2014 with a timeline heatmap " +
      "marking the suspicious moments.",
  },
];

// A horizontal coverflow: the focused card sits in the centre, and its neighbours shrink and
// fade the further out they are. The ±2 cards peek out past the ±1 cards just enough to read
// as the next stop on either side.
const SLOTS: Record<number, Slot> = {
  [-2]: { x: -92, scale: 0.5, z: "z-10", opacity: 0.35 },
  [-1]: { x: -56, scale: 0.7, z: "z-20", opacity: 0.6 },
  [0]: { x: 0, scale: 1, z: "z-30", opacity: 1 },
  [1]: { x: 56, scale: 0.7, z: "z-20", opacity: 0.6 },
  [2]: { x: 92, scale: 0.5, z: "z-10", opacity: 0.35 },
};

const transformFor = (slot: Slot) =>
  `translate(-50%, -50%) translateX(${slot.x}%) scale(${slot.scale})`;

const ADVANCE_MS = 4000;

/**
 * A wheel gesture is over once no event has arrived for this long.
 */
const WHEEL_QUIET_MS = 140;

/** How long after the pointer leaves before the carousel drives itself again. */
const RESUME_MS = 3000;

const TURN_MS = 700;

/**
 * Spacing between the turns a click takes to walk its card into focus.
 */
const STEP_MS = TURN_MS;

/** Lets the last turn land before the dialog covers the card. */
const OPEN_MS = TURN_MS;

/** Signed distance from the focused card, so the track wraps round. */
const offsetOf = (index: number, active: number) =>
  ((index - active + PROJECTS.length + 2) % PROJECTS.length) - 2;

const teamLine = (project: Project) => project.team.map((member) => `[${member}]`).join(", ");

export function ProjectsCarousel({ className }: { className?: string }) {
  const [active, setActive] = useState(0);
  // The dialog always shows the focused card, so stepping inside it turns the track too.
  const [expanded, setExpanded] = useState(false);
  const [paused, setPaused] = useState(false);
  // Which way the track last turned. The wrapping slot differs by direction, and only
  // that one jump is untransitioned.
  const [forward, setForward] = useState(true);
  // The card a click is walking into focus, if any.
  const [pending, setPending] = useState<Pending | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const resumeRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const heldRef = useRef(false);

  // Read by the timer, which outlives any one render.
  useEffect(() => {
    heldRef.current = paused || expanded || pending !== null;
  }, [paused, expanded, pending]);

  /**
   * Starts the cadence from this moment. Every turn restarts it, whoever caused it, so
   * a turn of the viewer's own is never followed a moment later by an automatic one.
   */
  const restart = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    timerRef.current = setInterval(() => {
      // A tick that lands while the track is held is skipped rather than rescheduled:
      // rebuilding the timer around every hold left the gap between turns anywhere
      // between a moment and a full ADVANCE_MS.
      if (heldRef.current) return;
      setForward(true);
      setActive((i) => (i + 1) % PROJECTS.length);
    }, ADVANCE_MS);
  };

  const step = (delta: number) => {
    setForward(delta > 0);
    setActive((i) => (i + delta + PROJECTS.length) % PROJECTS.length);
    restart();
  };

  const hold = () => {
    if (resumeRef.current) clearTimeout(resumeRef.current);
    resumeRef.current = null;
    setPaused(true);
  };

  const release = () => {
    if (resumeRef.current) clearTimeout(resumeRef.current);
    // Turns once on resuming, then leaves the interval to it. Without that first turn
    // the wait is RESUME_MS plus a whole fresh ADVANCE_MS before anything moves.
    resumeRef.current = setTimeout(() => {
      setPaused(false);
      step(1);
    }, RESUME_MS);
  };

  // Turns toward a card now and leaves the rest of the walk to the effect below. The
  // first turn has to happen on the click itself, or the track sits still for a beat.
  const goTo = (index: number, open: boolean) => {
    const offset = offsetOf(index, active);
    if (offset === 0) {
      if (open) setExpanded(true);
      return;
    }

    step(Math.sign(offset));
    setPending({ index, open });
  };

  useEffect(() => () => void (resumeRef.current && clearTimeout(resumeRef.current)), []);

  useEffect(() => {
    restart();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // A click on a card off the centre turns the track one slot at a time until that card
  // reaches the focus. Setting `active` outright would rotate several slots at once, and
  // only one slot may wrap untransitioned, so the other wrapping card would fly the length
  // of the track instead of turning with the rest.
  useEffect(() => {
    if (pending === null) return;

    const offset = offsetOf(pending.index, active);
    const id = setTimeout(
      () => {
        if (offset === 0) {
          if (pending.open) setExpanded(true);
          setPending(null);
        } else {
          step(Math.sign(offset));
        }
      },
      offset === 0 ? (pending.open ? OPEN_MS : 0) : STEP_MS
    );
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, active]);

  // Only a sideways wheel (a trackpad swipe) turns the track. Vertical wheels always
  // scroll the page, so the carousel never traps someone scrolling past it.
  useEffect(() => {
    const node = trackRef.current;
    if (!node) return;

    let last = 0;
    let turned = false;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();

      // Every event refreshes the gesture, including the ones that turn nothing, so the
      // quiet period is measured from the end of the whole swipe.
      const now = event.timeStamp;
      if (now - last > WHEEL_QUIET_MS) turned = false;
      last = now;

      if (turned) return;
      if (Math.abs(event.deltaX) < 2) return;
      turned = true;
      setPending(null);
      step(event.deltaX > 0 ? 1 : -1);
    };

    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
    // `step` only touches refs and state setters, so the listener is bound once rather
    // than rebound on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    setPending(null);
    step(event.key === "ArrowRight" ? 1 : -1);
  };

  const focused = PROJECTS[active];

  return (
    <>
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="Past CxC projects"
        onKeyDown={onKeyDown}
        className={cn("flex flex-col", className)}
      >
        <div ref={trackRef} className="@container-size relative min-h-0 flex-1">
          {PROJECTS.map((project, index) => {
            const offset = offsetOf(index, active);
            const slot = SLOTS[offset];

            return (
              <article
                key={project.title}
                onPointerEnter={hold}
                onPointerLeave={release}
                style={{
                  transform: transformFor(slot),
                  opacity: slot.opacity,
                  transitionDuration: `${TURN_MS}ms`,
                }}
                className={cn(
                  "absolute top-1/2 left-1/2 w-[min(60cqw,calc(96cqh*640/390))] origin-center border border-border bg-card sm:w-[min(42cqw,calc(96cqh*640/390))]",
                  "ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none",
                  offset === (forward ? 2 : -2)
                    ? "transition-none"
                    : "transition-[transform,opacity]",
                  slot.z
                )}
              >
                {/* A card off the centre turns into focus first, so a click never opens a
                    dialog for a project the viewer cannot properly see. */}
                <button
                  type="button"
                  onClick={() => goTo(index, true)}
                  className="block w-full cursor-pointer text-left focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <span className="sr-only">{`Read about ${project.title}`}</span>
                  <div className="relative aspect-640/390 w-full bg-card">
                    <Image
                      src={project.image}
                      alt=""
                      fill
                      sizes="(min-width: 1280px) 560px, 45vw"
                      draggable={false}
                      className="object-cover select-none"
                    />
                  </div>
                </button>
              </article>
            );
          })}
        </div>

        <div className="mx-auto flex w-full max-w-xl shrink-0 items-center gap-4 px-6 pt-[clamp(0.75rem,3svh,2rem)]">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous project"
            onClick={() => {
              setPending(null);
              step(-1);
            }}
          >
            <CaretLeftIcon weight="bold" />
          </Button>

          <div className="min-w-0 flex-1 text-center">
            <p className="truncate font-mono text-header-sub font-bold uppercase">
              {focused.title}
            </p>
            <p className="line-clamp-2 font-mono text-xs tracking-widest uppercase">
              {teamLine(focused)}
            </p>
          </div>

          <Button
            variant="outline"
            size="icon"
            aria-label="Next project"
            onClick={() => {
              setPending(null);
              step(1);
            }}
          >
            <CaretRightIcon weight="bold" />
          </Button>
        </div>

        <div className="flex shrink-0 justify-center gap-1 pt-[clamp(0.25rem,1svh,0.75rem)]">
          {PROJECTS.map((project, index) => (
            <button
              key={project.title}
              type="button"
              aria-label={`Show ${project.title}`}
              aria-current={index === active ? "true" : undefined}
              onClick={() => goTo(index, false)}
              className="group/dot p-1.5 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <span
                className={cn(
                  "block size-2.5 border-2 border-primary transition-colors motion-reduce:transition-none",
                  index === active ? "bg-primary" : "group-hover/dot:bg-primary/40"
                )}
              />
            </button>
          ))}
        </div>
      </div>

      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent
          showCloseButton={false}
          className="max-h-[calc(100svh-2rem)] gap-0 overflow-y-auto rounded-none border border-border p-0 ring-0 sm:max-w-4xl"
        >
          <div className="flex items-center gap-4 bg-primary py-2 pr-2 pl-6 text-primary-foreground">
            <DialogTitle className="min-w-0 flex-1 truncate text-header-sub font-bold uppercase">
              {focused.title}
            </DialogTitle>
            <span className="font-mono text-sm tracking-widest">
              {String(active + 1).padStart(2, "0")} / {String(PROJECTS.length).padStart(2, "0")}
            </span>
            <DialogClose asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close"
                className="text-primary-foreground hover:bg-dark-blue hover:text-primary-foreground"
              >
                <XIcon weight="bold" />
              </Button>
            </DialogClose>
          </div>

          <div className="grid md:grid-cols-[3fr_2fr]">
            <div className="flex items-center border-b border-border bg-dark-grey md:border-r md:border-b-0">
              <div className="relative aspect-640/390 w-full">
                <Image
                  src={focused.image}
                  alt={`${focused.title} screenshot`}
                  fill
                  sizes="(min-width: 768px) 32rem, 100vw"
                  className="object-cover"
                />
              </div>
            </div>

            <div className="flex flex-col gap-4 p-6">
              <div>
                <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
                  Team
                </p>
                <p className="mt-1 font-mono text-xs tracking-widest uppercase">
                  {teamLine(focused)}
                </p>
              </div>

              <DialogDescription className="text-header-small font-bold text-primary">
                {focused.blurb}
              </DialogDescription>
              <p className="leading-relaxed">{focused.summary}</p>

              <div className="mt-auto flex items-center gap-2 border-t border-border pt-4">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Previous project"
                  onClick={() => step(-1)}
                >
                  <CaretLeftIcon weight="bold" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Next project"
                  onClick={() => step(1)}
                >
                  <CaretRightIcon weight="bold" />
                </Button>
                <Button asChild className="ml-auto uppercase">
                  <a href={focused.url} target="_blank" rel="noreferrer">
                    View on Devpost
                    <ArrowUpRightIcon weight="bold" data-icon="inline-end" />
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
