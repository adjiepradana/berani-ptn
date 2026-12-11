interface PixelProgressProps {
  value: number;
  max?: number;
  color?: "green" | "gold" | "cyan" | "coral";
  label?: string;
  showPercent?: boolean;
  height?: "sm" | "md" | "lg";
}

const BAR_COLORS = {
  green: "bg-[#06D6A0]",
  gold: "bg-[#FFD166]",
  cyan: "bg-[#00E5FF]",
  coral: "bg-[#FF5E7E]",
};

const HEIGHTS = {
  sm: "h-3",
  md: "h-5",
  lg: "h-7",
};

export function PixelProgress({
  value,
  max = 100,
  color = "green",
  label,
  showPercent = false,
  height = "md",
}: PixelProgressProps) {
  const safeMax = max <= 0 ? 100 : max;
  const pct = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));

  return (
    <div className="w-full">
      {(label || showPercent) && (
        <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
          {label ? <span className="font-pixel text-sm">{label}</span> : <span />}
          {showPercent && <span className="font-pixel text-sm">{pct}%</span>}
        </div>
      )}
      <div
        className={`w-full border-2 border-[#102542] bg-white p-0.5 shadow-[2px_2px_0px_#102542] ${HEIGHTS[height]}`}
      >
        <div
          className={`h-full transition-all duration-300 ${BAR_COLORS[color]}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
