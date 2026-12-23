import Image from "next/image";
import Link from "next/link";

import { LEGAL_ROUTES } from "@/lib/constants/legal";

import { SocialLinks } from "./SocialLinks";

export function Footer() {
  return (
    <footer>
      {/* Replace width/height with your SVG's real dimensions (they set the aspect ratio). */}
      <Image
        src="/home/footer-terrain.svg"
        alt=""
        width={1442}
        height={406}
        className="block h-auto w-full"
      />

      <div className="-mt-40 flex min-h-120 flex-col justify-center bg-terrain text-background">
        <div className="mt-22 max-w-7xl px-10 sm:px-18">
          <p className="font-mono text-5xl leading-none font-semibold uppercase sm:text-6xl">
            Follow us
          </p>
          <p className="mt-3 font-mono text-sm tracking-wide uppercase sm:text-xl">
            Stay informed on the latest updates
          </p>

          <SocialLinks className="mt-8" />

          <nav aria-label="Legal" className="mt-10">
            <ul className="flex gap-6 font-mono text-sm tracking-widest uppercase">
              <li>
                <Link
                  href={LEGAL_ROUTES.privacy}
                  className="underline-offset-4 hover:underline"
                >
                  Privacy
                </Link>
              </li>
              <li>
                <Link href={LEGAL_ROUTES.terms} className="underline-offset-4 hover:underline">
                  Terms
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
