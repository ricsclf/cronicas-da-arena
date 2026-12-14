import type { ButtonHTMLAttributes, ReactNode } from "react";
import { audioService } from "@services/audio";

export type ButtonVariant = "gold" | "primary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  silent?: boolean;
  children: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  silent = false,
  className = "",
  onClick,
  onMouseEnter,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`g5c-btn g5c-btn--${variant} g5c-btn--${size} ${className}`.trim()}
      onMouseEnter={(e) => {
        if (!silent && !rest.disabled) audioService.playCue("hover");
        onMouseEnter?.(e);
      }}
      onClick={(e) => {
        if (!silent) audioService.playCue("click");
        onClick?.(e);
      }}
      {...rest}
    >
      {children}
    </button>
  );
}
