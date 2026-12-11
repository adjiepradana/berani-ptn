"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Users,
  BookOpenCheck,
  Settings,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import { SignOutButton } from "@/components/auth/SignOutButton";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: BarChart3, exact: true },
  { href: "/admin/users", label: "Pengguna", icon: Users },
  { href: "/admin/exams", label: "Ujian & Soal", icon: BookOpenCheck },
  { href: "/admin/settings", label: "Pengaturan", icon: Settings },
];

export function AdminShell({
  adminName,
  children,
}: {
  adminName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#EBF7FC]">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col border-r-4 border-[#102542] bg-[#102542] text-white">
        <div className="border-b-2 border-white/15 p-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center border-2 border-[#FFD166] bg-[#FFD166] text-[#102542]">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <p className="font-pixel text-lg font-bold text-[#FFD166]">
                ADMIN PANEL
              </p>
              <p className="text-xs text-white/75 truncate max-w-[150px]">
                {adminName}
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-2 p-3">
          {ADMIN_NAV.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`font-pixel flex items-center gap-2.5 border-2 px-3 py-2.5 text-sm font-bold transition-all ${
                  active
                    ? "border-[#FFD166] bg-[#FFD166] text-[#102542] shadow-[3px_3px_0px_#00E5FF]"
                    : "border-transparent text-white/85 hover:border-white/25 hover:bg-white/10"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t-2 border-white/15 p-3 space-y-2">
          <Link
            href="/dashboard"
            className="font-pixel flex items-center justify-center gap-2 border-2 border-[#00E5FF] bg-[#00E5FF] px-3 py-2 text-xs font-bold text-[#102542] hover:bg-[#5BEFFF]"
          >
            <ArrowLeft className="h-4 w-4" />
            Ke Aplikasi Siswa
          </Link>
          <div className="flex justify-center">
            <SignOutButton />
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b-4 border-[#102542] bg-[#102542] px-3 py-2.5 text-white md:hidden">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#FFD166]" />
          <span className="font-pixel text-base font-bold text-[#FFD166]">
            ADMIN BERANI PTN
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/dashboard"
            className="font-pixel border-2 border-[#00E5FF] bg-[#00E5FF] px-2 py-1 text-xs font-bold text-[#102542]"
          >
            Siswa
          </Link>
          <SignOutButton compact />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 pb-24 sm:p-6 md:pb-8 max-w-6xl w-full mx-auto">
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t-4 border-[#102542] bg-[#102542] text-white md:hidden">
        <div className="grid grid-cols-4">
          {ADMIN_NAV.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 text-center ${
                  active
                    ? "bg-[#FFD166] text-[#102542]"
                    : "text-white/80 hover:bg-white/10"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="font-pixel text-[11px] font-bold">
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
