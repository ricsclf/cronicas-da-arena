import type { CSSProperties } from "react";
import type { ProfileAvatarDef, ProfileFrameDef } from "@services/profile";

export interface AvatarBadgeProps {
  avatar: ProfileAvatarDef;
  frame: ProfileFrameDef;
  size?: number;
  className?: string;
}

export function AvatarBadge({ avatar, frame, size = 44, className = "" }: AvatarBadgeProps) {
  const style = {
    width: size,
    height: size,
    "--av-ring": frame.ringColor,
    "--av-accent": frame.accentColor,
  } as CSSProperties;

  return (
    <span className={`ast-avatar-frame ${className}`.trim()} style={style}>
      <img className="ast-avatar-img" src={avatar.src} alt={avatar.name} />
      <svg className="ast-avatar-ornament" viewBox="0 0 64 64" aria-hidden="true" fill="none">
        <circle cx="32" cy="32" r="29" stroke={frame.ringColor} strokeWidth="2.2" />
        <circle cx="32" cy="32" r="26" stroke={frame.accentColor} strokeWidth="0.9" strokeOpacity="0.65" />
        <path
          d="M32 1.5 L34.2 5.2 L32 8.2 L29.8 5.2 Z"
          fill={frame.accentColor}
          stroke={frame.ringColor}
          strokeWidth="0.6"
        />
        <path
          d="M32 55.8 L34.2 58.8 L32 62.5 L29.8 58.8 Z"
          fill={frame.ringColor}
        />
      </svg>
    </span>
  );
}
