export interface Sponsor {
  name: string;
  href: string;
  logo: string;
}

export interface SponsorTier {
  id: string;
  label: string;
  sponsors: readonly Sponsor[];
  row: string;
  tile: string;
  aspect: string;
  gradient?: string;
}

/**
 * Where some logos came from:
 * - Équité: primary logo (EN, with tagline), cut from their supplied EPS. Their brand guide
 *   puts the full-colour version on light backgrounds.
 * - Sovereign: crest only, from their site header; swap for a full lockup if they send one.
 * - AWAKE: wordmark from their site header; swap for an SVG if they send one.
 * - Red Bull: from Wikipedia, with the "Energy Drink" line removed.
 * - CEIMIA: their site logo has a white wordmark for dark headers; recoloured to BLACK here.
 */
export const SPONSOR_TIERS: readonly SponsorTier[] = [
  {
    id: "platinum",
    label: "Platinum sponsors",
    sponsors: [
      {
        name: "Équité Association",
        href: "https://www.equiteassociation.com",
        logo: "/sponsors/equite.svg",
      },
      { name: "EnStream", href: "https://www.enstream.com", logo: "/sponsors/enstream.svg" },
    ],
    row: "w-full sm:w-[89%] md:w-full",
    tile: "w-full md:w-[47%]",
    aspect: "aspect-5/2 sm:aspect-6/1 md:aspect-7/2",
    gradient: "linear-gradient(90deg, #bbbbbb 0%, #888888 100%)",
  },
  {
    id: "gold",
    label: "Gold sponsors",
    sponsors: [
      { name: "Huawei", href: "https://www.huawei.com", logo: "/sponsors/huawei.svg" },
      { name: "Pax AI", href: "https://www.paxai.com", logo: "/sponsors/pax.svg" },
      {
        name: "Sovereign PSG Corp",
        href: "https://sovereigncorp.ca",
        logo: "/sponsors/sovereign.webp",
      },
    ],
    row: "w-full sm:w-[77.2%] md:w-full",
    tile: "w-full sm:w-[48%] md:w-[30%]",
    aspect: "aspect-8/3",
    gradient: "linear-gradient(90deg, #ddcda1 0%, #b6963e 100%)",
  },
  {
    id: "silver",
    label: "Silver sponsors",
    sponsors: [
      { name: "Billennium", href: "https://billennium.com", logo: "/sponsors/billennium.svg" },
      { name: "DEG Services", href: "https://www.degservices.ca", logo: "/sponsors/deg.svg" },
      {
        name: "Mathematics Endowment Fund",
        href: "https://uwaterloo.ca/math-endowment-fund",
        logo: "/sponsors/mef.webp",
      },
    ],
    row: "w-full sm:w-[77.8%] md:w-full",
    tile: "w-full sm:w-[42.9%] md:w-[23.5%]",
    aspect: "aspect-8/3",
    gradient: "linear-gradient(90deg, #999790 0%, #696761 100%)",
  },
  {
    id: "bronze",
    label: "Bronze sponsors",
    sponsors: [
      { name: "Accenture", href: "https://www.accenture.com", logo: "/sponsors/accenture.svg" },
      { name: "CEIMIA", href: "https://ceimia.org/en", logo: "/sponsors/ceimia.svg" },
      {
        name: "Environics Analytics",
        href: "https://environicsanalytics.com",
        logo: "/sponsors/environics-analytics.svg",
      },
    ],
    row: "w-full",
    tile: "w-[47%] sm:w-[29.7%] md:w-[20%]",
    aspect: "aspect-8/3",
    gradient: "linear-gradient(90deg, #ddc1a1 0%, #b6763e 100%)",
  },
  {
    id: "in-kind",
    label: "In-kind sponsors",
    sponsors: [
      { name: "Backboard.io", href: "https://backboard.io", logo: "/sponsors/backboard.svg" },
      {
        name: "AWAKE Chocolate",
        href: "https://awakechocolate.com",
        logo: "/sponsors/awake.png",
      },
      {
        name: "Red Bull",
        href: "https://www.redbull.com/ca-en",
        logo: "/sponsors/redbull.svg",
      },
    ],
    row: "w-full",
    tile: "w-[42%] sm:w-[26%] md:w-[18%]",
    aspect: "aspect-8/3",
  },
];
