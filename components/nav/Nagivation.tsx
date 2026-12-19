"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { MobileNav } from "components/nav/MobileNavigation";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@/components/ui/navigation-menu";
import { navLinks } from "@/lib/constants/nav";

export function Nav() {
  const [isVisible, setIsVisible] = useState(true);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const delta = currentScrollY - lastScrollY.current;

      if (Math.abs(delta) < 8) {
        return;
      }

      if (delta > 0 && currentScrollY > 50) {
        setIsVisible(false);
      } else if (delta < 0) {
        setIsVisible(true);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={[
        "sticky top-0 z-50 bg-background transition-transform duration-300 ease-out",
        isVisible ? "translate-y-0" : "-translate-y-full",
      ].join(" ")}
    >
      <div className="flex h-(--nav-h) items-center justify-between gap-8 px-4 sm:px-6">
        <div className="flex shrink-0 items-center gap-4 sm:gap-5">
          <a
            aria-label="UW Data Science Club website"
            className="shrink-0"
            href="https://uwdatascience.ca"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Image
              src="/home/dsc-logo.svg"
              alt="UW Data Science Club"
              width={55}
              height={52}
              priority
            />
          </a>
          <span aria-hidden className="h-8 w-px bg-border" />
          <a
            aria-label="Major League Hacking website"
            className="shrink-0"
            href="https://mlh.io"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Image
              src="/mlh-logo-grayscale.svg"
              alt="Major League Hacking"
              width={311}
              height={131}
              priority
              className="h-6 w-auto sm:h-7"
            />
          </a>
        </div>

        <NavigationMenu
          aria-label="Main navigation"
          className="hidden max-w-none flex-1 justify-end lg:flex"
          viewport={false}
        >
          <NavigationMenuList className="gap-8 lg:gap-12">
            {navLinks.map((link) => (
              <NavigationMenuItem key={link.href}>
                <NavigationMenuLink
                  asChild
                  className="rounded-none p-0 font-mono text-lg tracking-widest uppercase hover:bg-transparent hover:text-primary focus:bg-transparent"
                >
                  <Link href={link.href}>[{link.label}]</Link>
                </NavigationMenuLink>
              </NavigationMenuItem>
            ))}
          </NavigationMenuList>
        </NavigationMenu>

        <MobileNav />

        {/* MLH trust badge: hangs from the top edge, taller than the bar, so it also slides
            its own height when the header hides. MLH has no badge in our BLUE, so the black
            badge is recoloured: its black takes `--primary` (lighten keeps the white). A filter
            is used because MLH's bucket sends no CORS headers, which rules out a CSS mask. */}
        <svg aria-hidden className="absolute size-0">
          <filter id="mlh-badge-primary" colorInterpolationFilters="sRGB">
            <feFlood style={{ floodColor: "var(--primary)" }} />
            <feComposite in2="SourceAlpha" operator="in" result="primary" />
            <feBlend in="SourceGraphic" in2="primary" mode="lighten" />
          </filter>
        </svg>
        <a
          id="mlh-trust-badge"
          className={[
            "block w-15 shrink-0 self-start transition-transform duration-300 ease-out motion-reduce:transition-none sm:w-20 lg:w-25",
            isVisible ? "translate-y-0" : "-translate-y-full",
          ].join(" ")}
          href="https://www.mlh.com/na?utm_source=na-hackathon&utm_medium=TrustBadge&utm_campaign=2027-season&utm_content=black"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Image
            src="https://logged-assets.s3.amazonaws.com/trust-badge/2027/mlh-trust-badge-2027-black.svg"
            alt="Major League Hacking 2027 Hackathon Season"
            width={393}
            height={688}
            unoptimized
            priority
            className="h-auto w-full origin-top animate-banner-drop [filter:url(#mlh-badge-primary)] motion-reduce:animate-none"
            style={{ animationDelay: "400ms" }}
          />
        </a>
      </div>
    </header>
  );
}
