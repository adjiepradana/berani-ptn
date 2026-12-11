import type { HTMLAttributes } from "react";

type PixelCardVariant = "white" | "sky" | "gold" | "cyan" | "green" | "navy" | "cream";

interface PixelCardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: PixelCardVariant;
  thickBorder?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
}

const VARIANT_CLASSES: Record<PixelCardVariant, string> = {
  white: "bg-white text-[#102542]",
  sky: "bg-[#E6F7FD] text-[#102542]",
  gold: "bg-[#FFF5D6] text-[#102542]",
  cyan: "bg-[#D9FBFF] text-[#102542]",
  green: "bg-[#DCFCF2] text-[#102542]",
  navy: "bg-[#102542] text-white",
  cream: "bg-[#FFFDF7] text-[#102542]",
};

const PADDING_CLASSES = {
  none: "",
  sm: "p-3",
  md: "p-4 sm:p-5",
  lg: "p-5 sm:p-7",
};

export function PixelCard({
  variant = "white",
  thickBorder = false,
  padding = "md",
  className = "",
  children,
  ...props
}: PixelCardProps) {
  return (
    <div
      className={`${thickBorder ? "border-4" : "border-2"} border-[#102542] shadow-[4px_4px_0px_#102542] ${VARIANT_CLASSES[variant]} ${PADDING_CLASSES[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
