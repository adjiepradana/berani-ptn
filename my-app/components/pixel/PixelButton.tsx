import type { ButtonHTMLAttributes } from "react";

type PixelButtonVariant = "gold" | "cyan" | "green" | "navy" | "white" | "coral";
type PixelButtonSize = "sm" | "md" | "lg";

interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: PixelButtonVariant;
  size?: PixelButtonSize;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<PixelButtonVariant, string> = {
  gold: "bg-[#FFD166] text-[#102542] hover:bg-[#FFC300]",
  cyan: "bg-[#00E5FF] text-[#102542] hover:bg-[#33ECFF]",
  green: "bg-[#06D6A0] text-[#102542] hover:bg-[#08E8AD]",
  navy: "bg-[#102542] text-white hover:bg-[#1A3761]",
  white: "bg-white text-[#102542] hover:bg-[#F0FAFF]",
  coral: "bg-[#FF5E7E] text-white hover:bg-[#FF7590]",
};

const SIZE_CLASSES: Record<PixelButtonSize, string> = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2.5 text-base",
  lg: "px-6 py-3.5 text-lg",
};

export function PixelButton({
  variant = "gold",
  size = "md",
  fullWidth = false,
  className = "",
  children,
  ...props
}: PixelButtonProps) {
  return (
    <button
      className={`font-pixel inline-flex items-center justify-center gap-2 font-bold border-2 border-[#102542] shadow-[4px_4px_0px_#102542] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_#102542] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-x-0 disabled:active:translate-y-0 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
