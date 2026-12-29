"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { STAFF_GROUP_LABEL, type StaffNavSection } from "@/lib/staff/nav";
import { cn } from "@/lib/utils";

type StaffNavProps = {
  groups: StaffNavSection[];
  onNavigate?: () => void;
};

/** The longest nav href that is the current path or a parent of it. */
function activeHref(pathname: string, hrefs: string[]): string | undefined {
  return hrefs
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
}

export function StaffNav({ groups, onNavigate }: StaffNavProps) {
  const pathname = usePathname();
  const hrefs = groups.flatMap(({ items }) => items.map((item) => item.href));
  const active = activeHref(pathname, hrefs);

  return (
    <nav aria-label="Staff portal" className="flex flex-col gap-6">
      {groups.map(({ group, items }) => (
        <div key={group} className="flex flex-col">
          <p className="flex items-center gap-2 px-3 pb-2 font-mono text-xs tracking-widest text-muted-foreground uppercase">
            <span aria-hidden className="size-2 border-2 border-primary" />
            {STAFF_GROUP_LABEL[group]}
          </p>
          {items.map((item) => {
            const number = hrefs.indexOf(item.href) + 1;
            const isActive = item.href === active;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 border-b border-border px-3 py-2.5 font-mono text-sm tracking-widest uppercase transition-colors motion-reduce:transition-none",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-accent hover:text-primary"
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "text-xs",
                    isActive ? "text-primary-foreground" : "text-muted-foreground"
                  )}
                >
                  {String(number).padStart(2, "0")}
                </span>
                {item.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
