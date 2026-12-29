import { connection } from "next/server";
import { CountdownPanel } from "@/components/home/coming-soon/CountdownPanel";
import { Hero } from "@/components/home/hero/Hero";
import { applicationService } from "@/server/applications/applications.service";

import { AboutSection } from "@/components/home/about/AboutSection";
import { ComingSoon } from "@/components/home/coming-soon/ComingSoon";
import { FaqSection } from "@/components/home/faq/FaqSection";
import { Footer } from "@/components/home/footer/Footer";
import { ProjectsSection } from "@/components/home/projects/ProjectsSection";
import { SponsorsSection } from "@/components/home/sponsors/SponsorsSection";
import { Team } from "@/components/home/team/Team";
import { Nav } from "@/components/nav";

export default async function Page() {
  await connection(); // Render per request, so the check uses the current time rather than the build time.

  const phase = applicationService.getPhase();
  const heroSection =
    phase === "not_open" ? (
      <ComingSoon>
        <CountdownPanel />
      </ComingSoon>
    ) : (
      <Hero deadline={applicationService.getDeadlineNotice()} closed={phase === "closed"} />
    );

  return (
    <div>
      <Nav />
      {heroSection}
      <AboutSection />
      <ProjectsSection />
      <SponsorsSection />
      <FaqSection />
      <Team />
      <Footer />
    </div>
  );
}
