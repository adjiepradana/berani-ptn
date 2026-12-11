"use client";

import { useEffect, useState } from "react";
import { CalendarClock } from "lucide-react";
import { PixelCard } from "@/components/pixel/PixelCard";

export function UtbkCountdown({ targetDateIso }: { targetDateIso: string }) {
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  } | null>(null);

  useEffect(() => {
    const compute = () => {
      const diff = new Date(targetDateIso).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      setTimeLeft({ days, hours, minutes, seconds });
    };

    compute();
    const id = setInterval(compute, 1000);
    return () => clearInterval(id);
  }, [targetDateIso]);

  return (
    <PixelCard variant="navy" thickBorder className="text-white">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#FFD166]">
            <CalendarClock className="h-5 w-5" />
            <span className="font-pixel text-sm font-bold uppercase tracking-wider">
              Hitung Mundur UTBK-SNBT
            </span>
          </div>
          <p className="text-xs text-white/75">
            Target Ujian:{" "}
            {new Date(targetDateIso).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>

        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            { label: "HARI", val: timeLeft?.days ?? "--" },
            { label: "JAM", val: timeLeft ? String(timeLeft.hours).padStart(2, "0") : "--" },
            { label: "MNT", val: timeLeft ? String(timeLeft.minutes).padStart(2, "0") : "--" },
            { label: "DTK", val: timeLeft ? String(timeLeft.seconds).padStart(2, "0") : "--" },
          ].map((box) => (
            <div
              key={box.label}
              className="border-2 border-[#FFD166] bg-[#1A3761] px-2.5 py-2 min-w-[54px]"
            >
              <span className="font-pixel block text-xl sm:text-2xl font-bold text-[#FFD166] leading-none">
                {box.val}
              </span>
              <span className="font-pixel block text-[10px] text-white/80 mt-1">
                {box.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </PixelCard>
  );
}
