import Link from "next/link";
import {
  Users,
  Sparkles,
  Crown,
  Target,
  Flame,
  Clock,
  ArrowRight,
} from "lucide-react";
import { requireAdminProfile } from "@/lib/auth";
import { getAdminDbClient } from "@/lib/supabase/admin";
import { getEffectiveSubscription } from "@/lib/constants";
import type { Profile } from "@/lib/types";
import { AdminShell } from "@/components/layout/AdminShell";
import { PixelCard } from "@/components/pixel/PixelCard";
import { PixelBadge } from "@/components/pixel/PixelBadge";

export const metadata = {
  title: "Admin Overview",
};

export default async function AdminOverviewPage() {
  const adminProfile = await requireAdminProfile();
  const admin = await getAdminDbClient();

  const { data: allProfiles } = await admin
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  const profiles = (allProfiles ?? []) as Profile[];
  const totalUsers = profiles.length;

  let activeTrials = 0;
  let activePremiums = 0;
  let streakGe3 = 0;

  for (const p of profiles) {
    const eff = getEffectiveSubscription(p);
    if (eff.tier === "trial") activeTrials++;
    if (eff.tier === "premium") activePremiums++;
    if (p.current_streak >= 3) streakGe3++;
  }

  // Diagnostic completion percentage
  const { data: diagnosticPackages } = await admin
    .from("exam_packages")
    .select("id")
    .eq("type", "diagnostic");

  const diagIds = (diagnosticPackages ?? []).map((p) => p.id);
  let diagnosticCompleters = 0;

  if (diagIds.length > 0) {
    const { data: diagAttempts } = await admin
      .from("exam_attempts")
      .select("user_id")
      .in("package_id", diagIds)
      .eq("status", "submitted");

    diagnosticCompleters = new Set(
      (diagAttempts ?? []).map((a) => a.user_id)
    ).size;
  }

  const diagnosticCompletionPct =
    totalUsers > 0 ? Math.round((diagnosticCompleters / totalUsers) * 100) : 0;

  // Total Lock-in platform hours
  const { data: lockInRows } = await admin
    .from("lock_in_sessions")
    .select("duration_seconds")
    .eq("status", "completed");

  const totalLockInSeconds = (lockInRows ?? []).reduce(
    (sum, r) => sum + (r.duration_seconds || 0),
    0
  );
  const totalLockInHours = (totalLockInSeconds / 3600).toFixed(1);

  const { data: recentPayments } = await admin
    .from("manual_payments")
    .select("id, package_name, amount_idr, duration_days, created_at, profiles!manual_payments_user_id_fkey(nickname, email)")
    .order("created_at", { ascending: false })
    .limit(5);

  const kpis = [
    {
      label: "Total User Terdaftar",
      value: totalUsers,
      target: "Target MVP: 100",
      icon: Users,
      variant: "white" as const,
    },
    {
      label: "User Trial Aktif",
      value: activeTrials,
      target: "Masa percobaan 7 hari",
      icon: Sparkles,
      variant: "cyan" as const,
    },
    {
      label: "User Premium Aktif",
      value: activePremiums,
      target: "Target MVP: 5–10",
      icon: Crown,
      variant: "gold" as const,
    },
    {
      label: "Penyelesaian Diagnostik",
      value: `${diagnosticCompletionPct}%`,
      target: `${diagnosticCompleters} user (Target ≥ 30%)`,
      icon: Target,
      variant: "green" as const,
    },
    {
      label: "User Streak ≥ 3 Hari",
      value: streakGe3,
      target: "Target MVP: ≥ 20",
      icon: Flame,
      variant: "white" as const,
    },
    {
      label: "Total Jam Lock-in",
      value: `${totalLockInHours} Jam`,
      target: `${(lockInRows ?? []).length} sesi selesai`,
      icon: Clock,
      variant: "sky" as const,
    },
  ];

  return (
    <AdminShell adminName={adminProfile.nickname || adminProfile.email}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <PixelBadge variant="navy">MVP VALIDATION METRICS</PixelBadge>
            <h1 className="font-pixel mt-1 text-2xl sm:text-3xl font-bold text-[#102542]">
              Overview Platform Berani PTN
            </h1>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <PixelCard key={kpi.label} variant={kpi.variant} thickBorder>
                <div className="flex items-center justify-between">
                  <span className="font-pixel text-xs font-bold uppercase text-[#102542]/75">
                    {kpi.label}
                  </span>
                  <Icon className="h-5 w-5 text-[#102542]" />
                </div>
                <p className="font-pixel mt-2 text-3xl font-bold">{kpi.value}</p>
                <p className="mt-1 text-xs font-semibold text-[#102542]/75">
                  {kpi.target}
                </p>
              </PixelCard>
            );
          })}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <PixelCard variant="white" thickBorder className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-pixel text-xl font-bold">
                Log Aktivasi Premium Terbaru
              </h2>
              <Link
                href="/admin/users"
                className="font-pixel text-sm font-bold underline flex items-center gap-1"
              >
                Kelola User <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            {!recentPayments || recentPayments.length === 0 ? (
              <p className="text-sm text-[#102542]/70 py-4">
                Belum ada transaksi aktivasi manual yang tercatat.
              </p>
            ) : (
              <div className="space-y-2">
                {recentPayments.map((pay) => {
                  const u = Array.isArray(pay.profiles)
                    ? pay.profiles[0]
                    : pay.profiles;
                  return (
                    <div
                      key={pay.id}
                      className="flex items-center justify-between border-2 border-[#102542] bg-[#F7FCFF] p-2.5 text-sm"
                    >
                      <div>
                        <p className="font-bold">
                          {u?.nickname || u?.email || "User"}
                        </p>
                        <p className="text-xs text-[#102542]/75">
                          {pay.package_name} ({pay.duration_days} hari)
                        </p>
                      </div>
                      <PixelBadge variant="green">
                        Rp {pay.amount_idr.toLocaleString("id-ID")}
                      </PixelBadge>
                    </div>
                  );
                })}
              </div>
            )}
          </PixelCard>

          <PixelCard variant="white" thickBorder className="space-y-3">
            <h2 className="font-pixel text-xl font-bold">Aksi Cepat Admin</h2>
            <div className="grid gap-2.5">
              <Link
                href="/admin/users"
                className="border-2 border-[#102542] bg-[#FFD166] p-3 font-pixel font-bold flex items-center justify-between hover:bg-[#FFC300]"
              >
                <span>Aktivasi / Perpanjang Premium User</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/admin/exams"
                className="border-2 border-[#102542] bg-[#00E5FF] p-3 font-pixel font-bold flex items-center justify-between hover:bg-[#33ECFF]"
              >
                <span>Kelola Paket Tryout & Impor Soal</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/admin/settings"
                className="border-2 border-[#102542] bg-[#06D6A0] p-3 font-pixel font-bold flex items-center justify-between hover:bg-[#08E8AD]"
              >
                <span>Ubah Tanggal UTBK & Link Komunitas</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </PixelCard>
        </div>
      </div>
    </AdminShell>
  );
}
