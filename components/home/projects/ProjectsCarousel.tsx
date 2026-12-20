"use client";

import Image from "next/image";
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { ArrowsOutSimpleIcon, CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";

import { ScrambleText } from "@/components/home/ScrambleText";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import {
  easeInQuad,
  easeOutCubic,
  focusedIndex,
  lookAt,
  shortestSteps,
  transformOf,
  wrapOffset,
} from "./coverflow";
import { type Project, ProjectModal } from "./ProjectModal";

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

const N = PROJECTS.length;

/** Time for the drift to carry the track along by one card. */
const DRIFT_MS_PER_CARD = 6000;

/** After a pause, the drift ramps back up to full speed over this long. */
const RAMP_MS = 600;

/** Quiet time after the last input before the drift picks up again. */
const RESUME_MS = 5000;

/**
 * A wheel gesture is over once no event has arrived for this long.
 */
const WHEEL_QUIET_MS = 140;

/** A press that travels less than this is a click, not a drag. */
const DRAG_SLOP_PX = 5;

/** How far a released drag coasts on, as this many ms of its release speed. */
const FLICK_MS = 120;

/** One slot of travel, as a fraction of a card's width: the ±1 keyframe in `coverflow.ts`. */
const SLOT_FRACTION = 0.56;

type Mode =
  | { kind: "drift"; since: number }
  | {
      kind: "tween";
      from: number;
      to: number;
      start: number;
      ms: number;
      onArrive?: () => void;
    }
  | { kind: "drag" }
  | { kind: "rest" };

/** What holds the drift still regardless of the resume timer. */
type Hold = "hover" | "drag" | "modal";

interface Drag {
  pointerId: number;
  startX: number;
  startPos: number;
  moved: boolean;
  lastX: number;
  lastT: number;
  /** Release speed, in cards per ms. */
  velocity: number;
}

// The first frame, so the server render already shows the cards in place.
const INITIAL_LOOKS = PROJECTS.map((_, index) => lookAt(wrapOffset(index, 0, N)));

/**
 * A coverflow that drifts continuously, one card every few seconds. Any input (the buttons,
 * dots, arrow keys, a sideways swipe, dragging the track, or resting the pointer on the
 * focused card) eases it onto the nearest card and holds it there; after a few quiet seconds
 * it drifts on. Clicking the focused card grows it into the project's modal.
 *
 * Motion runs in one animation-frame loop that writes the cards' transforms directly, so the
 * drift never re-renders React; only the focused index lives in state.
 */
export function ProjectsCarousel({ className }: { className?: string }) {
  const [active, setActive] = useState(0);
  const [modal, setModal] = useState<number | null>(null);

  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const posRef = useRef(0);
  const activeRef = useRef(0);
  const modeRef = useRef<Mode>({ kind: "rest" });
  const holdsRef = useRef(new Set<Hold>());
  const resumeRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const suppressClickRef = useRef(false);
  const visibleRef = useRef(true);
  const reducedRef = useRef(false);
  // Off from a modal closing until the pointer leaves the card it was resting on, so closing
  // the modal drifts on straight away instead of being held by that hover.
  const hoverArmedRef = useRef(true);

  const paint = () => {
    const pos = posRef.current;
    cardRefs.current.forEach((card, index) => {
      if (!card) return;
      const look = lookAt(wrapOffset(index, pos, N));
      card.style.transform = transformOf(look);
      card.style.opacity = String(look.opacity);
      card.style.zIndex = String(look.z);
    });

    const focused = focusedIndex(pos, N);
    if (focused !== activeRef.current) {
      activeRef.current = focused;
      setActive(focused);
    }
  };

  /** Any input: the drift stops waiting to resume until the input is over. */
  const interact = () => {
    if (resumeRef.current) clearTimeout(resumeRef.current);
    resumeRef.current = null;
  };

  const scheduleResume = () => {
    interact();
    if (reducedRef.current) return;
    resumeRef.current = setTimeout(function resume() {
      resumeRef.current = null;
      if (holdsRef.current.size > 0) return;
      // Still turning toward something the viewer asked for: look again shortly.
      if (modeRef.current.kind === "tween") {
        resumeRef.current = setTimeout(resume, 500);
        return;
      }
      modeRef.current = { kind: "drift", since: performance.now() };
    }, RESUME_MS);
  };

  /** Eases the track onto `target` (a whole card position), then calls `onArrive`. */
  const tweenTo = (target: number, onArrive?: () => void) => {
    interact();
    const from = posRef.current;
    if (reducedRef.current || Math.abs(target - from) < 0.001) {
      posRef.current = target;
      modeRef.current = { kind: "rest" };
      paint();
      onArrive?.();
      return;
    }
    modeRef.current = {
      kind: "tween",
      from,
      to: target,
      start: performance.now(),
      ms: 300 + 250 * Math.abs(target - from),
      onArrive,
    };
  };

  const step = (delta: number) => {
    tweenTo(Math.round(posRef.current) + delta);
    scheduleResume();
  };

  const openModal = (index: number) => {
    holdsRef.current.add("modal");
    interact();
    setModal(index);
  };

  // Closing the modal drifts on at once; the idle delay is only for input on the track itself.
  const closedModal = () => {
    setModal(null);
    holdsRef.current.delete("modal");
    holdsRef.current.delete("hover");
    hoverArmedRef.current = false;
    interact();
    if (!reducedRef.current) modeRef.current = { kind: "drift", since: performance.now() };
  };

  /** Turns the shortest way round to `index`, and opens it on arrival if asked to. */
  const goTo = (index: number, open: boolean) => {
    const nearest = Math.round(posRef.current);
    const target = nearest + shortestSteps(focusedIndex(nearest, N), index, N);
    tweenTo(target, open ? () => openModal(index) : undefined);
    if (!open) scheduleResume();
  };

  // A click on the focused card grows it into the modal, once it has settled; a click on any
  // other card turns it into focus first, so the modal always grows out of the centre.
  const onCardClick = (index: number) => {
    if (suppressClickRef.current) return;
    goTo(index, true);
  };

  /** Resting the pointer on the focused card holds the track on it. */
  const onCardHover = (index: number, event: PointerEvent) => {
    if (event.pointerType !== "mouse" || dragRef.current?.moved || !hoverArmedRef.current) {
      return;
    }
    if (holdsRef.current.has("hover") || index !== focusedIndex(posRef.current, N)) return;
    holdsRef.current.add("hover");
    interact();
    if (modeRef.current.kind === "drift") tweenTo(Math.round(posRef.current));
  };

  const onCardLeave = () => {
    hoverArmedRef.current = true;
    if (holdsRef.current.delete("hover")) scheduleResume();
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startPos: posRef.current,
      moved: false,
      lastX: event.clientX,
      lastT: event.timeStamp,
      velocity: 0,
    };
  };

  const onPointerMove = (event: PointerEvent) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.startX;
    if (!drag.moved) {
      if (Math.abs(dx) < DRAG_SLOP_PX) return;
      drag.moved = true;
      trackRef.current?.setPointerCapture(event.pointerId);
      holdsRef.current.add("drag");
      interact();
      modeRef.current = { kind: "drag" };
      // Picks up from wherever the track is now, mid-drift or mid-turn.
      drag.startPos = posRef.current + dx / slotPx();
    }

    posRef.current = drag.startPos - dx / slotPx();
    const dt = event.timeStamp - drag.lastT;
    if (dt > 0) drag.velocity = -(event.clientX - drag.lastX) / slotPx() / dt;
    drag.lastX = event.clientX;
    drag.lastT = event.timeStamp;
    paint();
  };

  const onPointerUp = (event: PointerEvent) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (!drag.moved) return;

    // The drag ends in a click on whatever card is under the pointer; that click is the
    // drag's, not a request to open the card.
    suppressClickRef.current = true;
    setTimeout(() => (suppressClickRef.current = false), 0);
    holdsRef.current.delete("drag");
    tweenTo(Math.round(posRef.current + drag.velocity * FLICK_MS));
    scheduleResume();
  };

  const slotPx = () => (cardRefs.current[0]?.offsetWidth ?? 400) * SLOT_FRACTION;

  // The animation loop. It only does work while something is moving and the track is on
  // screen; the browser already pauses it in background tabs.
  useEffect(() => {
    reducedRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reducedRef.current) modeRef.current = { kind: "drift", since: performance.now() };

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      // Clamped, so returning to the tab doesn't jump the track by however long it was away.
      const dt = Math.min(now - last, 64);
      last = now;
      const mode = modeRef.current;

      if (mode.kind === "drift" && visibleRef.current) {
        const ramp = easeInQuad(Math.min((now - mode.since) / RAMP_MS, 1));
        posRef.current += (dt / DRIFT_MS_PER_CARD) * ramp;
        paint();
      } else if (mode.kind === "tween") {
        const t = Math.min((now - mode.start) / mode.ms, 1);
        posRef.current = mode.from + (mode.to - mode.from) * easeOutCubic(t);
        paint();
        if (t >= 1) {
          modeRef.current = { kind: "rest" };
          mode.onArrive?.();
        }
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const observer = new IntersectionObserver(([entry]) => {
      visibleRef.current = entry.isIntersecting;
    });
    if (trackRef.current) observer.observe(trackRef.current);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      if (resumeRef.current) clearTimeout(resumeRef.current);
    };
    // The loop is started once and reads everything it needs through refs.
  }, []);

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
      step(event.deltaX > 0 ? 1 : -1);
    };

    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
    // `step` only touches refs, so the listener is bound once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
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
        <div
          ref={trackRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="@container-size relative min-h-0 flex-1 touch-pan-y select-none"
        >
          {PROJECTS.map((project, index) => (
            <article
              key={project.title}
              ref={(node) => {
                cardRefs.current[index] = node;
              }}
              onPointerEnter={(event) => onCardHover(index, event)}
              onPointerMove={(event) => onCardHover(index, event)}
              onPointerLeave={onCardLeave}
              style={{
                transform: transformOf(INITIAL_LOOKS[index]),
                opacity: INITIAL_LOOKS[index].opacity,
                zIndex: INITIAL_LOOKS[index].z,
              }}
              className="absolute top-1/2 left-1/2 w-[min(60cqw,calc(96cqh*640/390))] origin-center border border-border bg-card transition-colors will-change-transform hover:border-primary has-focus-visible:border-primary motion-reduce:transition-none sm:w-[min(42cqw,calc(96cqh*640/390))]"
            >
              <button
                type="button"
                onClick={() => onCardClick(index)}
                className="group block w-full cursor-pointer text-left focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <span className="sr-only">{`Read about ${project.title}`}</span>
                <div data-card-image className="relative aspect-640/390 w-full bg-card">
                  <Image
                    src={project.image}
                    alt=""
                    fill
                    sizes="(min-width: 1280px) 560px, 60vw"
                    draggable={false}
                    className="object-cover select-none"
                  />
                  <span
                    aria-hidden
                    className="absolute bottom-0 left-0 flex origin-bottom-left animate-pop-in items-center gap-1.5 bg-primary px-2 py-1 font-mono text-xs tracking-widest text-primary-foreground uppercase transition-colors group-hover:bg-dark-blue motion-reduce:animate-none motion-reduce:transition-none sm:px-3 sm:py-1.5"
                  >
                    <ArrowsOutSimpleIcon weight="bold" className="size-3.5" />
                    Details
                  </span>
                </div>
              </button>
            </article>
          ))}
        </div>

        <div className="shrink-0 -translate-y-[clamp(0.5rem,2svh,1.5rem)]">
          <div className="mx-auto flex w-full max-w-xl items-center gap-4 px-6 pt-[clamp(0.75rem,3svh,2rem)]">
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous project"
              onClick={() => step(-1)}
            >
              <CaretLeftIcon weight="bold" />
            </Button>

            <div className="min-w-0 flex-1 text-center">
              {/* Remounted per project, so each name decodes from scrambled glyphs. */}
              <p className="truncate font-mono text-header-sub font-bold uppercase">
                <ScrambleText
                  key={focused.title}
                  text={focused.title}
                  duration={450}
                  monospace
                />
              </p>
            </div>

            <Button
              variant="outline"
              size="icon"
              aria-label="Next project"
              onClick={() => step(1)}
            >
              <CaretRightIcon weight="bold" />
            </Button>
          </div>

          <div className="flex justify-center gap-1 pt-[clamp(0.25rem,1svh,0.75rem)]">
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
      </div>

      {modal !== null && (
        <ProjectModal
          project={PROJECTS[modal]}
          getOrigin={() => cardRefs.current[modal]}
          onClosed={closedModal}
        />
      )}
    </>
  );
}
