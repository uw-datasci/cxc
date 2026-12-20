import { SectionBar } from "@/components/ui/section-bar";
import type { Role } from "@/lib/auth/roles";
import { staffNavFor, type StaffHref } from "@/lib/staff/nav";

type StaffPageHeaderProps = {
  href: StaffHref;
  role: Role;
  description?: string;
};

/** Section bar numbered and titled to match the page's sidebar entry for this role. */
export function StaffPageHeader({ href, role, description }: StaffPageHeaderProps) {
  const items = staffNavFor(role).flatMap(({ items }) => items);
  const index = items.findIndex((item) => item.href === href);
  const item = items[index];

  return (
    <div className="flex flex-col gap-4">
      <SectionBar
        number={String(index + 1).padStart(2, "0")}
        title={item?.label ?? ""}
        className="mx-0 h-16 max-w-none px-5 min-[1328px]:mx-0 sm:px-8"
        titleClassName="sm:text-header-sub"
      />
      {description ? (
        <p className="max-w-prose font-mono text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
    </div>
  );
}
