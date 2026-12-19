import { SectionBar } from "@/components/ui/section-bar";
import { TEAM_GROUPS } from "@/lib/constants/team";
import { TeamMemberCard } from "./TeamMemberCard";

export function Team() {
  return (
    <section id="team" className="py-10 lg:min-h-svh">
      <SectionBar number="05" title="Our Team" />

      {/* One centered row per group. On desktop the cards take their height from the screen,
          so the three rows and their labels fit under the bar. */}
      <div className="mx-auto mt-16 flex max-w-7xl flex-col items-center gap-12 px-6 pb-24 lg:mt-[clamp(1rem,4svh,3rem)] lg:gap-[clamp(1rem,3svh,2.5rem)] lg:pb-0">
        {TEAM_GROUPS.map((group) => (
          <div key={group.id} className="w-fit max-w-full">
            <h3 className="mb-3 font-mono text-lg leading-none font-normal tracking-widest uppercase">
              {group.title} {group.members.length}
            </h3>
            <ul className="flex flex-wrap justify-center gap-6">
              {group.members.map((member) => (
                <li key={member.id} className="w-36 sm:w-40 lg:w-auto">
                  <TeamMemberCard member={member} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
