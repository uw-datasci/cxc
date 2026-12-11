export interface TeamMember {
  /** `<first>-<last>`; also names the photo, `public/team/<id>.webp`. */
  id: string;
  name: string;
  role: string;
}
export interface TeamGroup {
  id: string;
  title: string;
  members: readonly TeamMember[];
}

export const TEAM_GROUPS: readonly TeamGroup[] = [
  {
    id: "vps",
    title: "VP of CxC",
    members: [
      { id: "elrich-chen", name: "Elrich Chen", role: "VP of CxC" },
      { id: "karen-guan", name: "Karen Guan", role: "VP of CxC" },
    ],
  },
  {
    id: "execs",
    title: "Execs",
    members: [
      { id: "andrew-dai", name: "Andrew Dai", role: "CxC Coordinator" },
      { id: "edison-ying", name: "Edison Ying", role: "CxC Coordinator" },
      { id: "hang-zeng", name: "Hang Zeng", role: "CxC Coordinator" },
      { id: "lily-song", name: "Lily Song", role: "CxC Coordinator" },
      { id: "michael-liu", name: "Michael Liu", role: "CxC Coordinator" },
      { id: "richard-meng", name: "Richard Meng", role: "CxC Coordinator" },
    ],
  },
  {
    id: "advisors",
    title: "Advisors",
    members: [{ id: "michael-zhang", name: "Michael Zhang", role: "Advisor" }],
  },
];
