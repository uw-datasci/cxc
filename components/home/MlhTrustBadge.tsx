export function MlhTrustBadge() {
  return (
    <a
      href="https://mlh.io/na?utm_source=na-hackathon&utm_medium=TrustBadge&utm_campaign=2027-season&utm_content=gray"
      target="_blank"
      rel="noreferrer"
      className="fixed top-0 right-4 z-50 block w-16 md:right-10 md:w-20"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="https://s3.amazonaws.com/logged-assets/trust-badge/2027/mlh-trust-badge-2027-gray.svg"
        alt="Major League Hacking 2027 Hackathon Season"
        className="w-full"
      />
    </a>
  );
}
