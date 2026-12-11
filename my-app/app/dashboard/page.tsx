import Link from "next/link";
import {
  Flame,
  Zap,
  Timer,
  Target,
  Crown,
  ArrowRight,
  Clock,
  Sparkles,
} from "lucide-react";
import { requireStudentProfile, getGlobalSettings } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  computeLevelFromXp,
  getEffectiveSubscription,
} from "@/lib/constants";
import { StudentShell } from "@/components/layout/StudentShell";
import { PixelCard } from "@/components/pixel/PixelCard";
import { PixelBadge } from "@/components/pixel/PixelBadge";
import { PixelButton } from "@/components/pixel/PixelButton";
import { PixelProgress } from "@/components/pixel/PixelProgress";
import { UtbkCountdown } from "@/components/dashboard/UtbkCountdown";

export const metadata = {
  title: "Dashboard Siswa",
};

export default async function DashboardPage() {
  const profile = await requireStudentProfile();
  const settings = await getGlobalSettings();
  const supabase = await createClient();

  // Compute today's total focus minutes (in Asia/Jakarta day boundary)
  const now = new Date();
  const jakartaDateStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(now);
  const startOfDayJakarta = new Date(`${jakartaDateStr}T00:00:00+07:00`).toISOString();

  const { data: todaySessions } = await supabase
    .from("lock_in_sessions")
    .select("duration_seconds, status")
    .eq("user_id", profile.id)
    .eq("status", "completed")
    .gte("created_at", startOfDayJakarta);

  const todaySeconds = (todaySessions ?? []).reduce(
    (sum, s) => sum + (s.duration_seconds || 0),
    0
  );
  const todayMinutes = Math.floor(todaySeconds / 60);

  const { data: latestAttempts } = await supabase
    .from("exam_attempts")
    .select("id, score_total, submitted_at, exam_packages(title, type)")
    .eq("user_id", profile.id)
    .eq("status", "submitted")
    .order("submitted_at", { ascending: false })
    .limit(3);

  const levelInfo = computeLevelFromXp(profile.xp);
  const sub = getEffectiveSubscription(profile);

  return (
    <StudentShell profile={profile}>
      <div className="space-y-5">
        {/* Greeting + Target PTN */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <PixelBadge variant="cyan">
                {profile.education_status || "Pejuang PTN"}
              </PixelBadge>
              {profile.city && (
                <PixelBadge variant="white">{profile.city}</PixelBadge>
              )}
            </div>
            <h1 className="font-pixel mt-2 text-2xl sm:text-3xl font-bold text-[#102542]">
              Halo, {profile.nickname || profile.full_name || "Pejuang"}!
            </h1>
            <p className="text-sm font-medium text-[#102542]/80">
              Target Utama:{" "}
              <strong>
                {profile.target_ptn_1} — {profile.target_prodi_1}
              </strong>
              {profile.target_ptn_2 ? ` | Cadangan: ${profile.target_ptn_2}` : ""}
            </p>
          </div>
        </div>

        {/* UTBK Countdown */}
        <UtbkCountdown targetDateIso={settings.utbk_target_date} />

        {/* Subscription / Trial Banner */}
        {sub.tier === "trial" && (
          <PixelCard variant="gold" thickBorder>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-[#102542]" />
                  <span className="font-pixel text-lg font-bold">
                    Masa Trial 7 Hari Aktif — Sisa {sub.daysLeft} Hari Lagi!
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#102542]/85">
                  {sub.daysLeft !== null && sub.daysLeft <= 2
                    ? `Masa trial hampir habis! Kamu sudah mengumpulkan ${profile.xp} XP & streak ${profile.current_streak} hari. Lanjutkan akses penuh dengan Upgrade Premium.`
                    : "Nikmati semua tryout, pembahasan penuh, dan fitur fokus tanpa batas selama masa trial."}
                </p>
              </div>
              <Link href="/upgrade" className="shrink-0">
                <PixelButton variant="navy" size="sm">
                  <Crown className="h-4 w-4 text-[#FFD166]" /> Upgrade Premium
                </PixelButton>
              </Link>
            </div>
          </PixelCard>
        )}

        {sub.tier === "free" && (
          <PixelCard variant="white" thickBorder className="bg-[#FFEFF4]">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="font-pixel text-lg font-bold">
                  Akun Paket Gratis (Akses Terbatas)
                </p>
                <p className="text-xs sm:text-sm text-[#102542]/80">
                  Pembahasan soal dibatasi 3 soal awal. Upgrade ke Premium untuk
                  membuka seluruh paket Tryout & pembahasan lengkap!
                </p>
              </div>
              <Link href="/upgrade" className="shrink-0">
                <PixelButton variant="gold" size="sm">
                  <Crown className="h-4 w-4" /> Buka Premium
                </PixelButton>
              </Link>
            </div>
          </PixelCard>
        )}

        {sub.tier === "premium" && (
          <PixelCard variant="green" thickBorder>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-[#102542]" />
                <span className="font-pixel text-lg font-bold">
                  Status: Pejuang Premium Aktif
                </span>
              </div>
              <PixelBadge variant="navy">
                {sub.daysLeft !== null
                  ? `Aktif ${sub.daysLeft} hari lagi`
                  : "Aktif Penuh"}
              </PixelBadge>
            </div>
          </PixelCard>
        )}

        {/* Primary CTAs */}
        <div className="grid gap-3 sm:grid-cols-2">
          <Link href="/lock-in">
            <PixelCard
              variant="cyan"
              thickBorder
              className="hover:translate-x-[-2px] hover:translate-y-[-2px] transition-transform cursor-pointer h-full"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <PixelBadge variant="navy">FOKUS MODE</PixelBadge>
                  <h2 className="font-pixel text-2xl font-bold">
                    Mulai Lock-in
                  </h2>
                  <p className="text-xs sm:text-sm text-[#102542]/85">
                    Kumpulkan XP & capai min. {settings.daily_streak_min_minutes}{" "}
                    menit hari ini untuk jaga streak!
                  </p>
                </div>
                <div className="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-[#102542] bg-[#FFD166] shadow-[2px_2px_0px_#102542]">
                  <Timer className="h-6 w-6" />
                </div>
              </div>
            </PixelCard>
          </Link>

          <Link href="/tryout">
            <PixelCard
              variant="gold"
              thickBorder
              className="hover:translate-x-[-2px] hover:translate-y-[-2px] transition-transform cursor-pointer h-full"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <PixelBadge variant="navy">ASESMEN SNBT</PixelBadge>
                  <h2 className="font-pixel text-2xl font-bold">
                    Tes Diagnostik / Tryout
                  </h2>
                  <p className="text-xs sm:text-sm text-[#102542]/85">
                    Cek peta kekuatan & kelemahanmu di 7 subtes resmi UTBK-SNBT.
                  </p>
                </div>
                <div className="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-[#102542] bg-[#06D6A0] shadow-[2px_2px_0px_#102542]">
                  <Target className="h-6 w-6" />
                </div>
              </div>
            </PixelCard>
          </Link>
        </div>

        {/* Status Cards: Streak, Level/XP, Today Progress */}
        <div className="grid gap-4 sm:grid-cols-3">
          {/* Streak */}
          <PixelCard variant="white" thickBorder>
            <div className="flex items-center justify-between">
              <span className="font-pixel text-sm font-bold text-[#102542]/75">
                STREAK HARIAN
              </span>
              <Flame className="h-5 w-5 text-[#FF5E7E]" />
            </div>
            <p className="font-pixel mt-2 text-3xl font-bold">
              {profile.current_streak} Hari
            </p>
            <p className="mt-1 text-xs text-[#102542]/75">
              Rekor terbaik: <strong>{profile.longest_streak} hari</strong>
            </p>
          </PixelCard>

          {/* Level & XP */}
          <PixelCard variant="white" thickBorder>
            <div className="flex items-center justify-between">
              <span className="font-pixel text-sm font-bold text-[#102542]/75">
                LEVEL & XP
              </span>
              <Zap className="h-5 w-5 text-[#FFD166] fill-[#FFD166]" />
            </div>
            <p className="font-pixel mt-2 text-3xl font-bold">
              Level {levelInfo.level}
            </p>
            <div className="mt-2">
              <PixelProgress
                value={levelInfo.currentLevelXp}
                max={levelInfo.nextLevelXp}
                color="gold"
                height="sm"
              />
              <p className="mt-1 text-[11px] font-semibold text-[#102542]/75">
                {profile.xp} total XP ({levelInfo.currentLevelXp}/
                {levelInfo.nextLevelXp} menuju Lv {levelInfo.level + 1})
              </p>
            </div>
          </PixelCard>

          {/* Daily Target */}
          <PixelCard variant="white" thickBorder>
            <div className="flex items-center justify-between">
              <span className="font-pixel text-sm font-bold text-[#102542]/75">
                BELAJAR HARI INI
              </span>
              <Clock className="h-5 w-5 text-[#06D6A0]" />
            </div>
            <p className="font-pixel mt-2 text-3xl font-bold">
              {todayMinutes} / {profile.daily_target_minutes} mnt
            </p>
            <div className="mt-2">
              <PixelProgress
                value={todayMinutes}
                max={profile.daily_target_minutes}
                color="green"
                height="sm"
                showPercent
              />
            </div>
          </PixelCard>
        </div>

        {/* Recent Tryout Results */}
        <PixelCard variant="white" thickBorder>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-pixel text-xl font-bold">
              Riwayat Asesmen Terbaru
            </h2>
            <Link
              href="/tryout"
              className="font-pixel text-sm font-bold underline flex items-center gap-1"
            >
              Semua Paket <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {!latestAttempts || latestAttempts.length === 0 ? (
            <div className="border-2 border-dashed border-[#102542]/30 bg-[#F7FCFF] p-4 text-center">
              <p className="text-sm font-medium text-[#102542]/80">
                Kamu belum menyelesaikan Tes Diagnostik atau Tryout. Yuk mulai
                untuk memetakan kemampuan awalmu!
              </p>
              <Link href="/tryout" className="mt-3 inline-block">
                <PixelButton variant="cyan" size="sm">
                  Kerjakan Tes Diagnostik
                </PixelButton>
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {latestAttempts.map((att) => {
                const pkg = Array.isArray(att.exam_packages)
                  ? att.exam_packages[0]
                  : att.exam_packages;
                return (
                  <Link
                    key={att.id}
                    href={`/tryout/result/${att.id}`}
                    className="flex items-center justify-between border-2 border-[#102542] bg-[#F7FCFF] p-3 hover:bg-[#D9FBFF] transition-colors"
                  >
                    <div>
                      <p className="font-pixel text-base font-bold">
                        {pkg?.title ?? "Paket Ujian"}
                      </p>
                      <p className="text-xs text-[#102542]/70">
                        {att.submitted_at
                          ? new Date(att.submitted_at).toLocaleString("id-ID")
                          : ""}
                      </p>
                    </div>
                    <PixelBadge variant="green">
                      Skor: {Math.round(Number(att.score_total ?? 0))}
                    </PixelBadge>
                  </Link>
                );
              })}
            </div>
          )}
        </PixelCard>
      </div>
    </StudentShell>
  );
}
