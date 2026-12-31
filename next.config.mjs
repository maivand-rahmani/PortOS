import appPackages from "./src/apps/packages.generated.json" with { type: "json" };

/**
 * The one website that may show PortOS inside itself, like https://example.com.
 * Not set: PortOS can't be shown inside any website.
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

/**
 * Where Watch Together's rooms are, when they run apart from the site (`npm run rooms`).
 * Not set: PortOS serves the rooms itself, which needs a host that runs one long-lived process.
 */
const readRoomServer = (address = "") => {
  if (!address.trim()) {
    return "";
  }

  const { protocol, hostname, origin } = new URL(address.trim());

  if (protocol !== "https:" && !(protocol === "http:" && hostname === "localhost")) {
    throw new Error("NEXT_PUBLIC_WATCH_SERVER must be an https:// address, or http://localhost for trying it out.");
  }

  return origin;
};

const roomServer = readRoomServer(process.env.NEXT_PUBLIC_WATCH_SERVER);

/** Adds the outside hosts that installed app packages say they load from. */
const withAppSources = (policy) => {
  const directives = new Map(policy.map((line) => [line.split(" ")[0], line]));

  for (const [name, sources] of Object.entries(appPackages.csp)) {
    const line = directives.get(name) ?? `${name} 'self'`;

    directives.set(name, [line, ...sources.filter((source) => !line.includes(source))].join(" "));
  }

  return [...directives.values()];
};

const contentSecurityPolicy = withAppSources([
  "default-src 'self'",
  // The video players' scripts and frames are for Couch (src/apps/watch-together).
  "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://www.youtube.com https://player.twitch.tv",
  "style-src 'self' 'unsafe-inline'",
  // The Linux app's emulator paces itself with a small worker it makes from a blob.
  "worker-src 'self' blob:",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  ["connect-src 'self'", roomServer].filter(Boolean).join(" "),
  "frame-src https://www.youtube.com https://player.vimeo.com https://player.twitch.tv",
  // Video files from a link, or from the viewer's own device.
  "media-src 'self' blob: https:",
  ...(portfolioOrigin ? [`frame-ancestors ${portfolioOrigin}`] : []),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
])
  .join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,

  // App packages ship TypeScript source.
  transpilePackages: ["@portos/sdk", ...appPackages.packages],

  // The checked address, so that the shell uses the same one as the headers below.
  env: { NEXT_PUBLIC_PORTFOLIO_ORIGIN: portfolioOrigin, NEXT_PUBLIC_WATCH_SERVER: roomServer },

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
