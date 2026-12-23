import type { ReactNode } from "react";

import { SectionBar } from "@/components/ui/section-bar";
import { LEGAL_LAST_UPDATED } from "@/lib/constants/legal";

interface LegalDocumentProps {
  title: string;
  intro: ReactNode;
  children: ReactNode;
}

/**
 * A legal page (`/privacy`, `/terms`): a BLUE section bar with the title, the last-updated
 * date, and a readable mono column of {@link LegalSection}s. Links are BLUE and underlined.
 */
export function LegalDocument({ title, intro, children }: Readonly<LegalDocumentProps>) {
  return (
    <main className="py-10 sm:py-16">
      <h1 className="sr-only">{title}</h1>
      <SectionBar title={title} titleClassName="text-header-sub sm:text-header-main" />
      <article className="mx-auto flex max-w-3xl flex-col gap-10 px-6 pt-10 pb-20 font-mono text-base leading-relaxed tracking-wide [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 [&_a:hover]:text-dark-blue">
        <header className="flex flex-col gap-4">
          <p className="text-sm tracking-widest text-muted-foreground uppercase">
            Last updated {LEGAL_LAST_UPDATED}
          </p>
          <div className="flex flex-col gap-4">{intro}</div>
        </header>
        {children}
      </article>
    </main>
  );
}

/** One numbered section of a {@link LegalDocument}. */
export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-sans text-header-sub font-bold uppercase">{title}</h2>
      {children}
    </section>
  );
}

/** A square-bulleted list for legal copy. */
export function LegalList({ children }: { children: ReactNode }) {
  return (
    <ul className="flex flex-col gap-2 pl-5 [&>li]:relative [&>li]:before:absolute [&>li]:before:top-[0.6em] [&>li]:before:-left-5 [&>li]:before:size-2 [&>li]:before:border-2 [&>li]:before:border-primary [&>li]:before:content-['']">
      {children}
    </ul>
  );
}
