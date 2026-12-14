import type { HTMLAttributes, ReactNode } from "react";

export type BadgeTone = "gold" | "heroic" | "crimson" | "lunar";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  children: ReactNode;
}

export function Badge({ tone = "gold", className = "", children, ...rest }: BadgeProps) {
  return (
    <span className={`g5c-badge g5c-badge--${tone} ${className}`.trim()} {...rest}>
      {children}
    </span>
  );
}

export function ResourceIndicator({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string | number;
}) {
  return (
    <span className="g5c-resource-pill" title={label}>
      <span aria-hidden="true">{icon}</span>
      <span>
        {value} {label}
      </span>
    </span>
  );
}
