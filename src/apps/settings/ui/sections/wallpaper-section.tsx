"use client";

import { useRef } from "react";
import { Plus } from "lucide-react";

import { cn } from "@/shared/lib";
import { WALLPAPERS } from "@/shared/lib/app-data/wallpapers";
import type { UseSettingsAppResult } from "../../model/use-settings-app";

type WallpaperSectionProps = Pick<
  UseSettingsAppResult,
  "wallpaperId" | "customWallpaperDataUrl" | "setWallpaperId" | "setCustomWallpaper"
>;

export function WallpaperSection({
  wallpaperId,
  customWallpaperDataUrl,
  setWallpaperId,
  setCustomWallpaper,
}: WallpaperSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const dataUrl = reader.result as string;

      void setCustomWallpaper(dataUrl);
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const tileClassName = (selected: boolean) =>
    cn(
      "block aspect-[16/10] w-full overflow-hidden rounded-lg border border-mac-separator",
      selected && "outline-3 outline-offset-1 outline-accent",
    );

  return (
    <div className="grid grid-cols-3 gap-4 @max-xl:grid-cols-2">
      {WALLPAPERS.map((wallpaper) => (
        <button
          key={wallpaper.id}
          type="button"
          aria-pressed={wallpaper.id === wallpaperId}
          onClick={() => setWallpaperId(wallpaper.id)}
          className="text-center text-[12px]"
        >
          <span className={cn(tileClassName(wallpaper.id === wallpaperId), "relative")}>
            <span className="absolute inset-0" style={{ background: wallpaper.gradient }} />
            <span className="absolute inset-0" style={{ background: wallpaper.overlay }} />
          </span>
          <span className="mt-1 block">{wallpaper.name}</span>
        </button>
      ))}
      <button type="button" onClick={() => fileInputRef.current?.click()} className="text-center text-[12px]">
        <span
          className={cn(tileClassName(wallpaperId === "custom"), "flex items-center justify-center bg-mac-fill bg-cover bg-center")}
          style={customWallpaperDataUrl ? { backgroundImage: `url(${customWallpaperDataUrl})` } : undefined}
        >
          {customWallpaperDataUrl ? null : <Plus className="h-6 w-6 text-mac-secondary" aria-hidden="true" />}
        </span>
        <span className="mt-1 block">Add Photo…</span>
      </button>
      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
    </div>
  );
}
