export type Wallpaper = {
  id: string;
  name: string;
  gradient: string;
  overlay: string;
  orb1: string;
  orb2: string;
};

export const WALLPAPERS: Wallpaper[] = [
  {
    id: "default",
    name: "Golden Hour",
    gradient:
      "linear-gradient(180deg,#27306b 0%,#6b4a93 30%,#d9678a 50%,#ffa25c 62%,#ffd27d 68%,#9a5a78 69%,#3d2f63 84%,#141a3d 100%)",
    overlay: "url(/wallpapers/bridge-dusk.svg) center bottom / cover no-repeat",
    orb1: "rgba(120,160,255,0.16)",
    orb2: "rgba(255,190,120,0.12)",
  },
  {
    id: "bay-night",
    name: "Bay Night",
    gradient:
      "linear-gradient(180deg,#050814 0%,#0d1636 36%,#24336b 60%,#4a4f86 68%,#111a3a 69%,#070b1c 100%)",
    overlay: "url(/wallpapers/bridge-night.svg) center bottom / cover no-repeat",
    orb1: "rgba(90,120,255,0.16)",
    orb2: "rgba(255,150,90,0.08)",
  },
  {
    id: "dunes",
    name: "Dunes",
    gradient:
      "linear-gradient(165deg,#16205a 0%,#3b3c98 26%,#8a56b8 46%,#e2739a 62%,#f7a46b 74%,#7b3f74 100%)",
    overlay:
      "radial-gradient(120% 55% at 10% 108%,#1c1745 0 42%,transparent 42.3%),radial-gradient(130% 60% at 95% 110%,#3a2463 0 46%,transparent 46.3%),radial-gradient(150% 70% at 55% 122%,#8d3f78 0 52%,transparent 52.3%)",
    orb1: "rgba(120,160,255,0.22)",
    orb2: "rgba(255,190,120,0.14)",
  },
  {
    id: "midnight",
    name: "Midnight",
    gradient:
      "linear-gradient(160deg,#1e1b4b 0%,#1a1145 20%,#0f172a 50%,#020617 100%)",
    overlay:
      "radial-gradient(circle at 20% 20%,rgba(139,92,246,0.3),transparent 25%),radial-gradient(circle at 80% 80%,rgba(59,130,246,0.2),transparent 25%)",
    orb1: "rgba(139,92,246,0.15)",
    orb2: "rgba(37,99,235,0.12)",
  },
  {
    id: "sunset",
    name: "Sunset",
    gradient:
      "linear-gradient(160deg,#fecdd3 0%,#fda4af 15%,#fb7185 35%,#e11d48 60%,#9f1239 85%,#4c0519 100%)",
    overlay:
      "radial-gradient(circle at 30% 15%,rgba(255,255,255,0.45),transparent 22%),radial-gradient(circle at 70% 90%,rgba(251,191,36,0.3),transparent 30%)",
    orb1: "rgba(255,255,255,0.18)",
    orb2: "rgba(251,191,36,0.15)",
  },
  {
    id: "aurora",
    name: "Aurora",
    gradient:
      "linear-gradient(160deg,#064e3b 0%,#065f46 20%,#047857 40%,#0d9488 60%,#14b8a6 80%,#0f766e 100%)",
    overlay:
      "radial-gradient(circle at 25% 25%,rgba(52,211,153,0.35),transparent 25%),radial-gradient(circle at 75% 60%,rgba(34,211,238,0.25),transparent 30%),radial-gradient(circle at 50% 90%,rgba(167,243,208,0.2),transparent 25%)",
    orb1: "rgba(52,211,153,0.18)",
    orb2: "rgba(34,211,238,0.15)",
  },
  {
    id: "ocean",
    name: "Ocean",
    gradient:
      "linear-gradient(160deg,#cffafe 0%,#67e8f9 15%,#22d3ee 30%,#0891b2 55%,#155e75 80%,#0c4a6e 100%)",
    overlay:
      "radial-gradient(circle at 20% 20%,rgba(255,255,255,0.4),transparent 20%),radial-gradient(circle at 80% 30%,rgba(255,255,255,0.15),transparent 18%),radial-gradient(circle at 50% 100%,rgba(6,182,212,0.3),transparent 35%)",
    orb1: "rgba(255,255,255,0.15)",
    orb2: "rgba(103,232,249,0.20)",
  },
  {
    id: "rose",
    name: "Rose",
    gradient:
      "linear-gradient(160deg,#fce7f3 0%,#f9a8d4 18%,#f472b6 38%,#ec4899 58%,#be185d 82%,#831843 100%)",
    overlay:
      "radial-gradient(circle at 22% 18%,rgba(255,255,255,0.45),transparent 20%),radial-gradient(circle at 78% 75%,rgba(251,207,232,0.3),transparent 28%)",
    orb1: "rgba(255,255,255,0.16)",
    orb2: "rgba(249,168,212,0.18)",
  },
  {
    id: "forest",
    name: "Forest",
    gradient:
      "linear-gradient(160deg,#d9f99d 0%,#a3e635 15%,#65a30d 35%,#3f6212 60%,#1a2e05 85%,#052e16 100%)",
    overlay:
      "radial-gradient(circle at 25% 20%,rgba(255,255,255,0.35),transparent 20%),radial-gradient(circle at 70% 80%,rgba(132,204,22,0.25),transparent 30%)",
    orb1: "rgba(255,255,255,0.12)",
    orb2: "rgba(163,230,53,0.15)",
  },
  {
    id: "slate",
    name: "Slate",
    gradient:
      "linear-gradient(160deg,#f1f5f9 0%,#e2e8f0 18%,#94a3b8 40%,#64748b 60%,#334155 82%,#0f172a 100%)",
    overlay:
      "radial-gradient(circle at 20% 15%,rgba(255,255,255,0.5),transparent 22%),radial-gradient(circle at 80% 85%,rgba(148,163,184,0.2),transparent 25%)",
    orb1: "rgba(255,255,255,0.18)",
    orb2: "rgba(148,163,184,0.12)",
  },
];

export const DEFAULT_WALLPAPER_ID = "default";

export function getWallpaperById(id: string): Wallpaper {
  return WALLPAPERS.find((w) => w.id === id) ?? WALLPAPERS[0];
}
