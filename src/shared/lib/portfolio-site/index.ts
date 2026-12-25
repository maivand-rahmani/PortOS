/** The website that may show PortOS inside itself. Checked in `next.config.mjs`; empty when there is none. */
export const PORTFOLIO_ORIGIN = process.env.NEXT_PUBLIC_PORTFOLIO_ORIGIN ?? "";

/** The page of that website that opens as `boring-portfolio.html`. */
export const BORING_PORTFOLIO_URL = PORTFOLIO_ORIGIN ? `${PORTFOLIO_ORIGIN}/boring-portfolio` : "";

/** Tells the portfolio around PortOS that PortOS runs. Nobody else can read it, and without a portfolio nothing is sent. */
export function tellPortfolioReady(): void {
  if (!PORTFOLIO_ORIGIN || window.parent === window) {
    return;
  }

  window.parent.postMessage({ from: "port-os", type: "ready" }, PORTFOLIO_ORIGIN);
}
