import type { ReactNode } from "react";

/**
 * Content column of an auth page that is not an application step (sign-in, password
 * recovery). The Figma file has no frames for these, so it reuses the Step 0 (sign-up) language:
 * the 731px column and gutters of {@link ApplicationStepContent}, a mono eyebrow over a
 * bold title, with the header aligned to where step pages put theirs.
 */
export function AuthScreen({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="flex-1 px-6.25 pb-12 lg:px-10.75">
      <div className="lg:max-w-[731px]">
        <header className="mt-17 flex flex-col gap-1.25 lg:mt-44">
          <p className="font-mono text-sm text-muted-foreground lg:text-xl">{eyebrow}</p>
          <h1 className="font-bold">{title}</h1>
          {description && <p className="mt-1 text-lg text-muted-foreground">{description}</p>}
        </header>
        <div className="mt-5.75 lg:mt-12.75">{children}</div>
      </div>
    </main>
  );
}
