import { useSyncExternalStore } from "react";
import { editorialService } from "@editorial/service";

export function HeroPortrait({
  heroId,
  variant = "full",
  className = "",
}: {
  heroId: string;
  variant?: "full" | "thumb";
  className?: string;
}) {
  useSyncExternalStore(editorialService.subscribe, editorialService.getVersion);
  const def = editorialService.getHeroPresentationDef(heroId);
  const meta = editorialService.getHeroNarrative(heroId);
  const src = variant === "full" ? meta.fullBodySrc : meta.thumbSrc;
  const alt = def ? def.name : meta.name || heroId;

  return (
    <img
      src={src}
      alt={alt}
      className={`${variant === "full" ? "g5c-hero-fullbody" : ""} ${className}`.trim()}
      style={{ opacity: 1 }}
    />
  );
}
