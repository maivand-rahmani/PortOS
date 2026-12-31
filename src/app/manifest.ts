import type { MetadataRoute } from "next";

/** Lets a phone install PortOS: its own icon, full screen, no browser bars. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PortOS",
    short_name: "PortOS",
    description: "An operating system in the browser.",
    start_url: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#1b2a4a",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
