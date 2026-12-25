/**
 * The one website that may show PortOS inside itself, like https://example.com. The boring-portfolio.html app opens
 * the same website inside PortOS. Not set: PortOS can't be shown inside any website, and the app is not installed.
 */
const readPortfolioOrigin = (address = "") => {
  if (!address.trim()) {
    return "";
  }

  const { protocol, hostname, origin } = new URL(address.trim());
  const isSafe = protocol === "https:" || (protocol === "http:" && hostname === "localhost");

  if (!isSafe || hostname.includes("*")) {
    throw new Error("NEXT_PUBLIC_PORTFOLIO_ORIGIN must be one https:// address, or http://localhost for trying it out.");
  }

  return origin;
};

const portfolioOrigin = readPortfolioOrigin(process.env.NEXT_PUBLIC_PORTFOLIO_ORIGIN);

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://api.mistral.ai",
  `frame-src ${portfolioOrigin || "'none'"}`,
  ...(portfolioOrigin ? [`frame-ancestors ${portfolioOrigin}`] : []),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,

  // The checked address, so that the app and the shell use the same one as the headers below.
  env: { NEXT_PUBLIC_PORTFOLIO_ORIGIN: portfolioOrigin },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: contentSecurityPolicy,
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          // This header can't name a website. When there is one, frame-ancestors above does the same work.
          ...(portfolioOrigin
            ? []
            : [
                {
                  key: "X-Frame-Options",
                  value: "DENY",
                },
              ]),
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
