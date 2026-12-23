import type { ReactNode } from "react";

import { Footer } from "@/components/home/footer/Footer";
import { Nav } from "@/components/nav";

/** Shared frame of the legal pages: the site nav and footer around the document. */
export default function LegalLayout({ children }: { children: ReactNode }) {
  return (
    <div>
      <Nav />
      {children}
      <Footer />
    </div>
  );
}
