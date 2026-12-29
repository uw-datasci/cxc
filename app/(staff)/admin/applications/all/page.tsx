import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { ApplicationTable } from "@/components/applications/ApplicationTable";
import { PageNav } from "@/components/staff/PageNav";
import { PersonSearch } from "@/components/staff/PersonSearch";
import { RowDrawer } from "@/components/staff/RowDrawer";
import { StaffPageHeader } from "@/components/staff/StaffPageHeader";
import { Button } from "@/components/ui/button";
import { APPLICATION_FILTER_LABELS } from "@/lib/constants/application-form";
import { requireStaffPage } from "@/lib/staff/guard";
import { pageParam, textParam } from "@/lib/utils/search-params";
import { applicationService } from "@/server/applications/applications.service";
import { APPLICATION_FILTERS, type ApplicationFilter } from "@/types/application";

export const metadata: Metadata = { title: "All applications" };

const PAGE_PATH = "/admin/applications/all";

export default async function AllApplicationsPage({
  searchParams,
}: PageProps<"/admin/applications/all">) {
  const auth = await requireStaffPage(PAGE_PATH);
  const params = await searchParams;
  const status = textParam(params.status);
  const filter = APPLICATION_FILTERS.find((option) => option === status) ?? "submitted";
  const search = textParam(params.q);
  const page = pageParam(params.page);

  const list = await applicationService.listAll(auth.userId, { filter, search, page });
  if (page > list.pages) redirect(listHref(filter, search, list.pages));

  return (
    <div className="flex max-w-6xl flex-col gap-10">
      <StaffPageHeader
        href={PAGE_PATH}
        role={auth.role}
        description="Everyone's application, with names. If you're reviewing too, score an application before you read it here."
      />
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
            {APPLICATION_FILTERS.map((option) => (
              <Button
                key={option}
                asChild
                size="sm"
                variant={option === filter ? "default" : "outline"}
              >
                <Link
                  href={listHref(option, search)}
                  aria-current={option === filter ? "true" : undefined}
                >
                  {APPLICATION_FILTER_LABELS[option]} ({list.counts[option]})
                </Link>
              </Button>
            ))}
          </nav>
          <div className="w-full sm:w-96">
            <PersonSearch
              key={search}
              action={PAGE_PATH}
              query={search}
              label="Search applications"
              placeholder="Name, university or program"
              params={{ status: filter }}
            />
          </div>
        </div>
        {search ? (
          <p className="font-mono text-sm">
            {list.total} {list.total === 1 ? "match" : "matches"} for “{search}”.{" "}
            <Link href={listHref(filter)} className="underline underline-offset-4">
              Clear search
            </Link>
          </p>
        ) : null}
        {list.applications.length > 0 ? (
          <RowDrawer key={`${filter}-${search}-${page}`}>
            <ApplicationTable applications={list.applications} />
          </RowDrawer>
        ) : search ? null : (
          <p className="font-mono text-sm">Nothing here yet.</p>
        )}
        <PageNav
          label="Application pages"
          page={page}
          pages={list.pages}
          hrefFor={(next) => listHref(filter, search, next)}
        />
      </div>
    </div>
  );
}

function listHref(filter: ApplicationFilter, search = "", page = 1): string {
  const params = new URLSearchParams({ status: filter });
  if (search) params.set("q", search);
  if (page > 1) params.set("page", String(page));
  return `${PAGE_PATH}?${params}`;
}
