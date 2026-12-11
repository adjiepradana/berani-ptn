"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Timer,
  FileSpreadsheet,
  Users,
  Crown,
  ShieldCheck,
} from "lucide-react";
import type { Profile } from "@/lib/types";
import { getEffectiveSubscription } from "@/lib/constants";
import { PixelBadge } from "@/components/pixel/PixelBadge";
import { SignOutButton } from "@/components/auth/SignOutButton";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Beranda", icon: LayoutDashboard },
  { href: "/lock-in", label: "Lock-in", icon: Timer },
  { href: "/tryout", label: "Tryout", icon: FileSpreadsheet },
  { href: "/community", label: "Komunitas", icon: Users },
  { href: "/upgrade", label: "Upgrade", icon: Crown },
];

export function StudentShell({
  profile,
  children,
}: {
  profile: Profile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const sub = getEffectiveSubscription(profile);

  return (
    <div className="min-h-screen flex flex-col bg-pixel-sky bg-pixel-grid">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b-4 border-[#102542] bg-[#5BC0EB]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <img
              src="/images/berani-logo.jpg"
              alt="Berani PTN"
              className="h-9 w-9 border-2 border-[#102542] object-cover pixelated shadow-[2px_2px_0px_#102542]"
            />
            <div className="leading-none">
              <span className="font-pixel block text-lg font-bold text-[#102542]">
                BERANI PTN
              </span>
              <span className="font-pixel block text-[11px] font-bold text-[#102542]/80">
                LVL {profile.level} • {profile.xp} XP
              </span>
            </div>
          </Link>

          {/* Desktop Inline Nav */}
          <nav className="hidden md:flex items-center gap-1.5">
            {NAV_ITEMS.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/dashboard" &&
                  pathname.startsWith(`${item.href}/`));
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`font-pixel inline-flex items-center gap-1.5 border-2 border-[#102542] px-3 py-1.5 text-sm font-bold transition-all ${
                    active
                      ? "bg-[#FFD166] text-[#102542] shadow-[2px_2px_0px_#102542]"
                      : "bg-white/90 text-[#102542] hover:bg-[#00E5FF]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <PixelBadge
              variant={
                sub.tier === "premium"
                  ? "gold"
                  : sub.tier === "trial"
                    ? "cyan"
                    : "white"
              }
            >
              {sub.tier === "premium"
                ? "PREMIUM"
                : sub.tier === "trial"
                  ? `TRIAL ${sub.daysLeft ?? 0}H`
                  : "GRATIS"}
            </PixelBadge>

            {profile.role === "admin" && (
              <Link
                href="/admin"
                className="font-pixel inline-flex items-center gap-1 border-2 border-[#102542] bg-[#102542] px-2.5 py-1.5 text-xs font-bold text-[#FFD166] shadow-[2px_2px_0px_#102542] hover:bg-[#1B3A66]"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            )}

            <SignOutButton compact />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-3 pt-4 pb-24 sm:px-6 md:pb-10">
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigasi Utama"
        className="fixed bottom-0 left-0 right-0 z-40 border-t-4 border-[#102542] bg-white md:hidden"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" &&
                pathname.startsWith(`${item.href}/`));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 text-center transition-colors ${
                  active
                    ? "bg-[#FFD166] text-[#102542]"
                    : "bg-white text-[#102542]/75 hover:bg-[#E6F7FD]"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="font-pixel text-[11px] font-bold leading-none">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
