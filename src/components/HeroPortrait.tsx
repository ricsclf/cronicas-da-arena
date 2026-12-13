import { getHeroPresentation } from "@factions/narrative";

export function HeroPortrait({
  heroId,
  variant = "full",
  className = "",
}: {
  heroId: string;
  variant?: "full" | "thumb";
  className?: string;
}) {
  const { def, meta } = getHeroPresentation(heroId);
  const src = variant === "full" ? meta.fullBodySrc : meta.thumbSrc;
  const alt = def ? def.name : heroId;

  return (
    <img
      src={src}
      alt={alt}
      className={`${variant === "full" ? "g5c-hero-fullbody" : ""} ${className}`.trim()}
      style={{ opacity: 1 }}
    />
  );
}
