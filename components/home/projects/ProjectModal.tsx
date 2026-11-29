"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef } from "react";
import { ArrowUpRightIcon, XIcon } from "@phosphor-icons/react";
import { Dialog as DialogPrimitive } from "radix-ui";

import { Button } from "@/components/ui/button";
import { Dialog, DialogOverlay, DialogPortal } from "@/components/ui/dialog";

export interface Project {
  title: string;
  blurb: string;
  team: string[];
  /** The project's Devpost page. */
  url: string;
  /** Screenshot from that page's gallery. */
  image: string;
  summary: string;
}

interface ProjectModalProps {
  project: Project;
  /** Returns the carousel card the modal grows out of and shrinks back into. */
  getOrigin: () => HTMLElement | null;
  /** Called once the close animation has finished; the parent then unmounts the modal. */
  onClosed: () => void;
}

const OPEN_MS = 500;
const CLOSE_MS = 400;
const FADE_MS = 150;
const EASE = "cubic-bezier(0.2, 0, 0, 1)";

export const teamLine = (project: Project) =>
  project.team.map((member) => `[${member}]`).join(", ");

type Rect = Pick<DOMRect, "left" | "top" | "right" | "bottom" | "width">;

/** `clip-path` that cuts `panel` down to the part of it that `card` covers. */
const clipTo = (card: Rect, panel: Rect) =>
  `inset(${Math.max(0, card.top - panel.top)}px ${Math.max(0, panel.right - card.right)}px ` +
  `${Math.max(0, panel.bottom - card.bottom)}px ${Math.max(0, card.left - panel.left)}px)`;

/** Transform that lays a box at `to` over the box at `from` (same aspect ratio). */
const overlay = (from: Rect, to: Rect) =>
  `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})`;

/**
 * A fixed copy of the screenshot, laid over the modal's image box. It carries the picture
 * between the card and the modal, so the image itself never stretches or reloads.
 */
function makeGhost(src: string, at: Rect) {
  const ghost = document.createElement("img");
  ghost.src = src;
  ghost.alt = "";
  ghost.setAttribute("aria-hidden", "true");
  Object.assign(ghost.style, {
    position: "fixed",
    left: `${at.left}px`,
    top: `${at.top}px`,
    width: `${at.width}px`,
    aspectRatio: "640 / 390",
    objectFit: "cover",
    transformOrigin: "0 0",
    zIndex: "60",
    pointerEvents: "none",
  });
  document.body.append(ghost);
  return ghost;
}

/**
 * The project's full write-up. It opens by growing out of its carousel card: the screenshot
 * flies from the card into the modal's image box while the panel is revealed outward from the
 * card's footprint, and closing plays the same thing in reverse back into the card.
 */
export function ProjectModal({
  project,
  getOrigin,
  onClosed,
}: Readonly<ProjectModalProps>) {
  const panelRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const phaseRef = useRef<"opening" | "open" | "closing">("opening");
  const closeQueuedRef = useRef(false);
  const startedRef = useRef(false);
  const ghostsRef = useRef(new Set<HTMLImageElement>());

  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Measures everything the grow and shrink need, or null when there is no card to use. */
  const measure = () => {
    const panel = panelRef.current;
    const image = imageRef.current;
    const origin = getOrigin();
    const cardImage = origin?.querySelector<HTMLElement>("[data-card-image]");
    const src = origin?.querySelector("img")?.currentSrc;
    if (!panel || !image || !cardImage || !src || reduced()) return null;

    return {
      panel,
      image,
      src,
      card: cardImage.getBoundingClientRect(),
      panelRect: panel.getBoundingClientRect(),
      imageRect: image.getBoundingClientRect(),
      fading: [...panel.querySelectorAll<HTMLElement>("[data-modal-fade]")],
    };
  };

  const close = useCallback(() => {
    if (phaseRef.current === "closing") return;
    if (phaseRef.current === "opening") {
      closeQueuedRef.current = true;
      return;
    }
    phaseRef.current = "closing";

    const finish = () => {
      const origin = getOrigin();
      if (origin) origin.style.visibility = "";
      onClosed();
    };

    const m = measure();
    const panel = panelRef.current;
    overlayRef.current?.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: m ? CLOSE_MS : FADE_MS,
      easing: EASE,
      fill: "forwards",
    });

    if (!m) {
      panel
        ?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, fill: "forwards" })
        .finished.then(finish, finish);
      return;
    }

    const ghost = makeGhost(m.src, m.imageRect);
    ghostsRef.current.add(ghost);
    m.image.style.opacity = "0";
    for (const el of m.fading) {
      el.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: CLOSE_MS * 0.4,
        easing: "linear",
        fill: "forwards",
      });
    }
    m.panel.animate(
      [{ clipPath: "inset(0px 0px 0px 0px)" }, { clipPath: clipTo(m.card, m.panelRect) }],
      { duration: CLOSE_MS, easing: EASE, fill: "forwards" }
    );
    ghost
      .animate([{ transform: "none" }, { transform: overlay(m.card, m.imageRect) }], {
        duration: CLOSE_MS,
        easing: EASE,
        fill: "forwards",
      })
      .finished.then(() => {
        finish();
        // The ghost sits exactly on the card, so it can outlive the modal by a frame or two
        // while React unmounts it; removing it first would flash the panel behind.
        window.setTimeout(() => ghost.remove(), 50);
      });
    // The dependencies are props that are fixed for this modal's lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [getOrigin, onClosed]);

  // Grow in. Radix mounts the portal a render after this component, so this starts from the
  // panel's ref, which is attached during commit, before paint: the modal never shows at full
  // size for a frame first. Its image box and the overlay are attached by then too.
  const grow = () => {
    const opened = () => {
      phaseRef.current = "open";
      if (closeQueuedRef.current) close();
    };

    const m = measure();
    const panel = panelRef.current;
    const backdrop = overlayRef.current;
    backdrop?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: m ? OPEN_MS : FADE_MS,
      easing: EASE,
      fill: "backwards",
    });

    if (!m) {
      panel
        ?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, fill: "backwards" })
        .finished.then(opened, opened);
      return;
    }

    const origin = getOrigin();
    if (origin) origin.style.visibility = "hidden";
    const ghost = makeGhost(m.src, m.imageRect);
    ghostsRef.current.add(ghost);
    m.image.style.opacity = "0";

    for (const el of m.fading) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: OPEN_MS * 0.4,
        delay: OPEN_MS * 0.6,
        easing: "linear",
        fill: "backwards",
      });
    }
    m.panel.animate(
      [{ clipPath: clipTo(m.card, m.panelRect) }, { clipPath: "inset(0px 0px 0px 0px)" }],
      { duration: OPEN_MS, easing: EASE, fill: "backwards" }
    );
    ghost
      .animate([{ transform: overlay(m.card, m.imageRect) }, { transform: "none" }], {
        duration: OPEN_MS,
        easing: EASE,
        fill: "backwards",
      })
      .finished.then(
        () => {
          m.image.style.opacity = "";
          ghost.remove();
          opened();
        },
        () => ghost.remove()
      );
  };

  const attachPanel = (node: HTMLDivElement | null) => {
    panelRef.current = node;
    if (!node || startedRef.current) return;
    startedRef.current = true;
    grow();
  };

  // If the modal is torn down without its close animation (say, a route change), the card
  // must not stay hidden and no ghost may be left floating. The close path removes its own
  // ghost a moment after unmount, so only ghosts still mid-flight are taken here.
  useEffect(() => {
    const ghosts = ghostsRef.current;
    return () => {
      if (phaseRef.current !== "closing") {
        const origin = getOrigin();
        if (origin) origin.style.visibility = "";
        ghosts.forEach((ghost) => ghost.remove());
      }
    };
    // Unmount only. `getOrigin` is a fresh closure on every parent render, but it always
    // reads the same card, so re-running this on each one would wrongly tear the modal down.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  return (
    <Dialog open onOpenChange={(next) => !next && close()}>
      <DialogPortal>
        <DialogOverlay
          ref={overlayRef}
          className="data-open:animate-none data-closed:animate-none"
        />
        <DialogPrimitive.Content
          ref={attachPanel}
          className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100svh-2rem)] w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto border border-border bg-popover text-sm text-popover-foreground outline-none sm:max-w-4xl lg:max-w-6xl"
        >
          <div className="flex items-center gap-4 bg-primary py-2 pr-2 pl-6 text-primary-foreground">
            <DialogPrimitive.Title
              data-modal-fade
              className="min-w-0 flex-1 truncate text-header-sub font-bold uppercase"
            >
              {project.title}
            </DialogPrimitive.Title>
            <DialogPrimitive.Close asChild>
              <Button
                data-modal-fade
                variant="ghost"
                size="icon"
                aria-label="Close"
                className="text-primary-foreground hover:bg-dark-blue hover:text-primary-foreground"
              >
                <XIcon weight="bold" />
              </Button>
            </DialogPrimitive.Close>
          </div>

          <div className="grid md:grid-cols-[3fr_2fr] lg:grid-cols-[2fr_1fr]">
            <div className="flex items-center border-b border-border bg-dark-grey md:border-r md:border-b-0">
              <div ref={imageRef} className="relative aspect-640/390 w-full">
                <Image
                  src={project.image}
                  alt={`${project.title} screenshot`}
                  fill
                  sizes="(min-width: 1024px) 48rem, (min-width: 768px) 32rem, 100vw"
                  className="object-cover"
                />
              </div>
            </div>

            <div data-modal-fade className="flex flex-col gap-4 p-6">
              <div>
                <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
                  Team
                </p>
                <p className="mt-1 font-mono text-xs tracking-widest uppercase">
                  {teamLine(project)}
                </p>
              </div>

              <DialogPrimitive.Description className="text-header-small font-bold text-primary">
                {project.blurb}
              </DialogPrimitive.Description>
              <p className="leading-relaxed">{project.summary}</p>

              <div className="mt-auto flex border-t border-border pt-4">
                <Button asChild className="ml-auto uppercase">
                  <a href={project.url} target="_blank" rel="noreferrer">
                    View on Devpost
                    <ArrowUpRightIcon weight="bold" data-icon="inline-end" />
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
