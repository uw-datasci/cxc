export interface TeamMember {
  id: string;
  name: string;
  role: string;
  image?: string;
}
export interface TeamGroup {
  id: string;
  title: string;
  members: readonly TeamMember[];
}

// TODO: replace placeholder members with the real team (names, roles, photos). The roster
// is not confirmed yet; this is the expected shape (2 VPs, 6 execs, 1 advisor).
export const TEAM_GROUPS: readonly TeamGroup[] = [
  {
    id: "vps",
    title: "VP of CxC",
    members: [
      { id: "vp-1", name: "Firstname Lastname", role: "VP of CxC" },
      { id: "vp-2", name: "Firstname Lastname", role: "VP of CxC" },
    ],
  },
  {
    id: "execs",
    title: "Execs",
    members: [
      { id: "exec-1", name: "Firstname Lastname", role: "Exec" },
      { id: "exec-2", name: "Firstname Lastname", role: "Exec" },
      { id: "exec-3", name: "Firstname Lastname", role: "Exec" },
      { id: "exec-4", name: "Firstname Lastname", role: "Exec" },
      { id: "exec-5", name: "Firstname Lastname", role: "Exec" },
      { id: "exec-6", name: "Firstname Lastname", role: "Exec" },
    ],
  },
  {
    id: "advisors",
    title: "Advisors",
    members: [{ id: "advisor-1", name: "Firstname Lastname", role: "Advisor" }],
  },
];
