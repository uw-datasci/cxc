"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

type GreyscaleImageProps = ImageProps & {
  colourOnMobile?: boolean;
};

/**
 * A `next/image` that loads in greyscale and fades to full colour the first time its nearest
 * `group` ancestor is hovered, focused or tapped, then stays in colour. Give the wrapping
 * link, figure or label the `group` class; without one the image stays grey.
 *
 * Until hydration (or without JS) the CSS variants carry the reveal on their own: colour while
 * the group is hovered or keyboard-focused, or while a preceding `peer` checkbox is checked.
 *
 * With `colourOnMobile`, the greyscale applies only on screens `sm` and up that have a fine
 * pointer to hover with. Phone-sized screens and touch devices show full colour from the
 * start, for images whose tap goes straight to a link and so would never be seen in colour.
 */
export function GreyscaleImage({
  colourOnMobile = false,
  className,
  alt,
  ...props
}: Readonly<GreyscaleImageProps>) {
  const ref = useRef<HTMLImageElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (revealed) return;
    const trigger = ref.current?.closest(".group");
    if (!trigger) return;

    const reveal = () => setRevealed(true);
    trigger.addEventListener("pointerenter", reveal);
    trigger.addEventListener("focusin", reveal);
    return () => {
      trigger.removeEventListener("pointerenter", reveal);
      trigger.removeEventListener("focusin", reveal);
    };
  }, [revealed]);

  return (
    <Image
      ref={ref}
      alt={alt}
      className={cn(
        "transition-[filter] duration-500 motion-reduce:transition-none",
        !revealed && [
          colourOnMobile ? "sm:pointer-fine:grayscale" : "grayscale",
          "group-hover:grayscale-0 group-focus-visible:grayscale-0 peer-checked:grayscale-0",
        ],
        className
      )}
      {...props}
    />
  );
}
