import { Film } from "lucide-react";

import { cn } from "../host";

import { thumbnail, type Media } from "../model/media";

/** A still from the video where the source gives one away, and a film reel where it doesn't. */
export function Thumbnail({ media, className }: { media: Media; className?: string }) {
  const image = thumbnail(media);

  return image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={image} alt="" className={cn("object-cover", className)} />
  ) : (
    <span className={cn("flex items-center justify-center bg-mac-fill text-mac-secondary", className)}>
      <Film className="h-5 w-5" aria-hidden="true" />
    </span>
  );
}
