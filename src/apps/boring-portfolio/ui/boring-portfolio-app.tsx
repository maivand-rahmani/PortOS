"use client";

import { BORING_PORTFOLIO_URL } from "@/shared/lib/portfolio-site";

export function BoringPortfolioApp() {
  return (
    <iframe
      src={BORING_PORTFOLIO_URL}
      title="boring-portfolio.html"
      className="block h-full min-h-0 w-full border-0 bg-white"
    />
  );
}
