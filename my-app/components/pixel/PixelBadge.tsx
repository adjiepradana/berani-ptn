import type { HTMLAttributes } from "react";

type PixelBadgeVariant = "gold" | "green" | "cyan" | "navy" | "coral" | "white";

interface PixelBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: PixelBadgeVariant;
}

const BADGE_CLASSES: Record<PixelBadgeVariant, string> = {
  gold: "bg-[#FFD166] text-[#102542]",
  green: "bg-[#06D6A0] text-[#102542]",
  cyan: "bg-[#00E5FF] text-[#102542]",
  navy: "bg-[#102542] text-white",
  coral: "bg-[#FF5E7E] text-white",
  white: "bg-white text-[#102542]",
};

export function PixelBadge({
  variant = "gold",
  className = "",
  children,
  ...props
}: PixelBadgeProps) {
  return (
    <span
      className={`font-pixel inline-flex items-center gap-1 border-2 border-[#102542] shadow-[2px_2px_0px_#102542] px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${BADGE_CLASSES[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
