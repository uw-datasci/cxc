import type { Metadata } from "next";
import Link from "next/link";

import { revokeInviteAction } from "@/app/(staff)/admin/actions";
import { PersonSearch } from "@/components/staff/PersonSearch";
import { InviteForm, RoleForm } from "@/components/staff/RoleForm";
import { StaffPageHeader } from "@/components/staff/StaffPageHeader";
import { Button } from "@/components/ui/button";
import { canChangeRole, DEFAULT_ROLE, grantableRoles, ROLE_LABEL } from "@/lib/auth/roles";
import { requireStaffPage } from "@/lib/staff/guard";
import { formatDate, formatDateTime } from "@/lib/utils/date";
import { textParam } from "@/lib/utils/search-params";
import { peopleService } from "@/server/people/people.service";
import type { TeamLogEntry } from "@/types/people";

export const metadata: Metadata = { title: "People" };

const CELL = "px-4 py-3";
const HEAD =
  "border-b border-border font-mono text-xs tracking-widest text-muted-foreground uppercase";
const TEAM_VIEW = "team";

export default async function PeoplePage({ searchParams }: PageProps<"/admin/people">) {
  const auth = await requireStaffPage("/admin/people");
  const params = await searchParams;
  const query = textParam(params.q);
  const teamOnly = textParam(params.view) === TEAM_VIEW;
  const isSuperadmin = auth.role === "superadmin";

  const [people, invites, log] = await Promise.all([
    peopleService.search(auth.userId, query, teamOnly),
    peopleService.listInvites(auth.userId),
    isSuperadmin ? peopleService.teamLog(auth.userId) : Promise.resolve([]),
  ]);
  const options = grantableRoles(auth.role);
  const inviteOptions = options.filter((role) => role !== DEFAULT_ROLE);

  return (
    <div className="flex max-w-5xl flex-col gap-10">
      <StaffPageHeader
        href="/admin/people"
        role={auth.role}
        description={
          isSuperadmin
            ? "Find anyone by name or email and change their role, or invite someone who hasn't signed up yet. Organizers are the CxC team; superadmins are its VPs."
            : "Find anyone by name or email. You can set or invite hackers, volunteers and reviewers; only a superadmin can make organizers."
        }
      />

      <section className="flex flex-col gap-4">
        <nav aria-label="Filter people" className="flex gap-2">
          <ViewLink href="/admin/people" active={!teamOnly}>
            Everyone
          </ViewLink>
          <ViewLink href={`/admin/people?view=${TEAM_VIEW}`} active={teamOnly}>
            CxC team
          </ViewLink>
        </nav>

        <PersonSearch
          action="/admin/people"
          query={query}
          params={teamOnly ? { view: TEAM_VIEW } : {}}
        />

        <div className="overflow-x-auto border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className={HEAD}>
              <tr>
                <th className={`${CELL} font-normal`}>Name</th>
                <th className={`${CELL} font-normal`}>Email</th>
                <th className={`${CELL} font-normal`}>Joined</th>
                <th className={`${CELL} font-normal`}>Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {people.map((person) => {
                const editable =
                  person.userId !== auth.userId &&
                  canChangeRole(auth.role, person.role, "user");
                return (
                  <tr key={person.userId}>
                    <td className={`${CELL} font-bold`}>{person.name}</td>
                    <td className={`${CELL} font-mono text-xs`}>{person.email}</td>
                    <td
                      className={`${CELL} font-mono text-xs whitespace-nowrap text-muted-foreground`}
                    >
                      {formatDate(person.joinedAt)}
                    </td>
                    <td className={CELL}>
                      {editable ? (
                        <RoleForm
                          userId={person.userId}
                          name={person.name}
                          current={person.role}
                          options={options}
                        />
                      ) : (
                        <span className="font-mono text-xs tracking-widest uppercase">
                          {ROLE_LABEL[person.role]}
                          {person.userId === auth.userId ? " (you)" : ""}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {people.length === 0 ? (
            <p className="px-4 py-6 font-mono text-sm text-muted-foreground">
              {query
                ? `No one matches “${query}”.`
                : teamOnly
                  ? "No organizers yet."
                  : "No accounts yet."}
            </p>
          ) : null}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-header-small font-bold uppercase">Invites</h2>
          <p className="max-w-prose font-mono text-sm text-muted-foreground">
            For someone without an account. They get the role once they sign up with this email
            and verify it.
          </p>
        </div>
        <InviteForm options={inviteOptions} />

        {invites.length > 0 ? (
          <div className="overflow-x-auto border border-border bg-card">
            <table className="w-full text-left text-sm">
              <thead className={HEAD}>
                <tr>
                  <th className={`${CELL} font-normal`}>Email</th>
                  <th className={`${CELL} font-normal`}>Role</th>
                  <th className={`${CELL} font-normal`}>Invited</th>
                  <th className={`${CELL} font-normal`}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {invites.map((invite) => (
                  <tr key={invite.email}>
                    <td className={`${CELL} font-mono text-xs`}>{invite.email}</td>
                    <td className={`${CELL} font-mono text-xs tracking-widest uppercase`}>
                      {ROLE_LABEL[invite.role]}
                    </td>
                    <td className={`${CELL} font-mono text-xs text-muted-foreground`}>
                      {formatDateTime(invite.invitedAt)}
                      {invite.invitedByName ? ` · ${invite.invitedByName}` : ""}
                    </td>
                    <td className={`${CELL} text-right`}>
                      {canChangeRole(auth.role, DEFAULT_ROLE, invite.role) ? (
                        <form action={revokeInviteAction}>
                          <input type="hidden" name="email" value={invite.email} />
                          <Button type="submit" size="sm" variant="outline">
                            Revoke
                          </Button>
                        </form>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      {isSuperadmin ? <TeamLog log={log} /> : null}
    </div>
  );
}

function ViewLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Button asChild size="sm" variant={active ? "default" : "outline"}>
      <Link href={href} aria-current={active ? "page" : undefined}>
        {children}
      </Link>
    </Button>
  );
}

/** Superadmin only: changes into or out of the CxC team, including claimed invites. */
function TeamLog({ log }: { log: TeamLogEntry[] }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-header-small font-bold uppercase">Team change log</h2>
      <div className="overflow-x-auto border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead className={HEAD}>
            <tr>
              <th className={`${CELL} font-normal`}>When</th>
              <th className={`${CELL} font-normal`}>Person</th>
              <th className={`${CELL} font-normal`}>Change</th>
              <th className={`${CELL} font-normal`}>By</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {log.map((entry) => (
              <tr key={entry.id}>
                <td
                  className={`${CELL} font-mono text-xs whitespace-nowrap text-muted-foreground`}
                >
                  {formatDateTime(entry.changedAt)}
                </td>
                <td className={CELL}>
                  {entry.targetName ?? entry.targetEmail ?? "Deleted account"}
                </td>
                <td
                  className={`${CELL} font-mono text-xs tracking-widest whitespace-nowrap uppercase`}
                >
                  {entry.oldRole ? ROLE_LABEL[entry.oldRole] : "User"} →{" "}
                  {ROLE_LABEL[entry.newRole]}
                </td>
                <td className={CELL}>{entry.changedByName ?? "Database"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {log.length === 0 ? (
          <p className="px-4 py-6 font-mono text-sm text-muted-foreground">
            No team changes yet.
          </p>
        ) : null}
      </div>
    </section>
  );
}
