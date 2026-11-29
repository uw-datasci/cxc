import { existsSync } from "node:fs";
import path from "node:path";
import Image from "next/image";
import { UserIcon } from "@phosphor-icons/react/dist/ssr";

import type { TeamMember } from "@/lib/constants/team";

interface TeamMemberCardProps {
  member: TeamMember;
}

export function TeamMemberCard({ member }: Readonly<TeamMemberCardProps>) {
  const { id, name, role } = member;
  const photo = `/team/${id}.webp`;
  // Checked on the server, so a member whose photo isn't in yet shows the placeholder
  // rather than the browser's broken-image icon.
  const hasPhoto = existsSync(path.join(process.cwd(), "public", photo));

  return (
    <figure className="group relative aspect-4/5 overflow-hidden bg-border lg:h-[min(clamp(6rem,calc((100svh-21rem)/3),13.5rem),calc((min(100vw,80rem)-10.5rem)/6*1.25))]">
      {hasPhoto ? (
        <Image
          src={photo}
          alt=""
          fill
          sizes="(min-width: 1024px) 12rem, 10rem"
          className="object-cover object-top"
        />
      ) : (
        <UserIcon
          aria-hidden
          weight="fill"
          className="absolute inset-x-0 bottom-0 mx-auto size-4/5 translate-y-[12%] text-card"
        />
      )}

      <div
        aria-hidden
        className="absolute inset-0 bg-dark-grey/70 opacity-0 transition-opacity duration-200 group-hover:opacity-100 motion-reduce:transition-none"
      />

      <figcaption className="absolute inset-x-0 bottom-0 flex flex-col p-4 text-lg text-background lg:p-[clamp(0.5rem,1.5svh,1rem)] lg:text-[clamp(0.75rem,1.8svh,1.125rem)] opacity-0 transition-opacity duration-200 group-hover:opacity-100 motion-reduce:transition-none [@media(hover:none)]:bg-dark-grey/80 [@media(hover:none)]:opacity-100">
        <span>{name}</span>
        <span>{role}</span>
      </figcaption>
    </figure>
  );
}
