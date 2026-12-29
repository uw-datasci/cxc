import Link from "next/link";

import { Button } from "@/components/ui/button";

type PageNavProps = {
  label: string;
  page: number;
  pages: number;
  hrefFor: (page: number) => string;
};

/** Previous and next links for a paged table. Nothing when there's only one page. */
export function PageNav({ label, page, pages, hrefFor }: PageNavProps) {
  if (pages <= 1) return null;
  return (
    <nav aria-label={label} className="flex items-center gap-4 font-mono text-sm">
      {page > 1 ? (
        <Button asChild size="sm" variant="outline">
          <Link href={hrefFor(page - 1)}>Previous</Link>
        </Button>
      ) : null}
      <span>
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Button asChild size="sm" variant="outline">
          <Link href={hrefFor(page + 1)}>Next</Link>
        </Button>
      ) : null}
    </nav>
  );
}
