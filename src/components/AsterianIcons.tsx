import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base(size = 20, props: SVGProps<SVGSVGElement> = {}) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.65,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    ...props,
  };
}

export function IconSwords({ size = 22, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M14.5 17.5 3 6V3h3l11.5 11.5" />
      <path d="m13 19 6-6" />
      <path d="m16 16 4 4" />
      <path d="m19 21 2-2" />
      <path d="M14.5 6.5 18 3h3v3l-3.5 3.5" />
      <path d="m5 14 4 4" />
      <path d="m7 17-3 3" />
      <path d="m3 19 2 2" />
    </svg>
  );
}

export function IconScroll({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M8 21h10a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v14a2 2 0 0 1-2 2Z" />
      <path d="M4 17V7a2 2 0 0 1 2-2" />
      <path d="M10 8h6" />
      <path d="M10 12h6" />
      <circle cx="14.5" cy="16.5" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconHelm({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M12 3a7 7 0 0 0-7 7v5l3.5 2.5V12l3.5-1.5L15.5 12v5.5L19 15v-5a7 7 0 0 0-7-7Z" />
      <path d="M12 3v7.5" />
      <path d="M8.5 17.5 12 21l3.5-3.5" />
    </svg>
  );
}

export function IconCards({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <rect x="7" y="4" width="11" height="15" rx="2" />
      <path d="M5 7 3.5 7.6a2 2 0 0 0-1.1 2.5l3.6 9.3a2 2 0 0 0 2.6 1.1L14 18.5" />
      <path d="m12.5 8.5.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconGrimoire({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19v18H7.5A2.5 2.5 0 0 0 5 22Z" />
      <path d="M5 22V4.5" />
      <path d="M12.5 8.5 13.4 10.6 15.5 11.5 13.4 12.4 12.5 14.5 11.6 12.4 9.5 11.5 11.6 10.6Z" fill="currentColor" stroke="none" />
      <path d="M7.5 17.5H19" />
    </svg>
  );
}

export function IconCrystal({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="m12 2 4.5 6.5L12 22 7.5 8.5Z" />
      <path d="M7.5 8.5 3.5 12l5 7.5" />
      <path d="M16.5 8.5 20.5 12l-5 7.5" />
      <path d="M12 2v20" />
    </svg>
  );
}

export function IconBanner({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M5 3h14v18l-7-4.2L5 21Z" />
      <path d="m12 7 1.2 2.6 2.8.4-2 2 .5 2.8L12 13.5 9.5 14.8l.5-2.8-2-2 2.8-.4Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconOpenBook({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M12 6.5C10 4.5 6.5 4 3 4.8V19c3.5-.8 7-.3 9 1.7 2-2 5.5-2.5 9-1.7V4.8c-3.5-.8-7-.3-9 1.7Z" />
      <path d="M12 6.5v14.2" />
      <path d="M6 9h3.5M6 12.5h3.5M14.5 9H18M14.5 12.5H18" />
    </svg>
  );
}

export function IconCoin({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.22" />
      <circle cx="12" cy="12" r="6" />
      <path d="M12 8.2 14.6 12 12 15.8 9.4 12Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconShard({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="m12 2.5 7 6.3-2.4 10.7L12 22l-4.6-2.5L5 8.8Z" fill="currentColor" fillOpacity="0.24" />
      <path d="M5 8.8h14" />
      <path d="M12 2.5 9.2 8.8 12 22l2.8-13.2Z" />
    </svg>
  );
}

export function IconBell({ size = 19, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M6 9a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9Z" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </svg>
  );
}

export function IconGear({ size = 19, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

export function IconVolume({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M11 5 6 9H3v6h3l5 4Z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  );
}

export function IconVolumeOff({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M11 5 6 9H3v6h3l5 4Z" />
      <path d="m21 9-6 6" />
      <path d="m15 9 6 6" />
    </svg>
  );
}

export function IconBack({ size = 16, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </svg>
  );
}

export function IconPause({ size = 16, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <rect x="6" y="4" width="4" height="16" rx="1" />
      <rect x="14" y="4" width="4" height="16" rx="1" />
    </svg>
  );
}

export function IconChevron({ dir, size = 22, ...props }: IconProps & { dir: "left" | "right" }) {
  return (
    <svg {...base(size, props)}>
      <path d={dir === "left" ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"} />
    </svg>
  );
}

export function IconStar({ size = 14, ...props }: IconProps) {
  return (
    <svg {...base(size, { strokeWidth: 0, fill: "currentColor", ...props })}>
      <path d="m12 1.5 2.3 7.2L21.5 11l-7.2 2.3L12 20.5l-2.3-7.2L2.5 11l7.2-2.3Z" />
    </svg>
  );
}
