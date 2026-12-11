"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Play,
  Square,
  Maximize2,
  Minimize2,
  AlertTriangle,
  Sparkles,
  Flame,
  Info,
  CheckCircle2,
} from "lucide-react";
import { useLockInStore } from "@/stores/useLockInStore";
import {
  LOCKIN_SUBJECT_OPTIONS,
  formatTimerClock,
} from "@/lib/constants";
import {
  startLockInSessionAction,
  finishLockInSessionAction,
} from "@/app/lock-in/actions";
import { PixelCard } from "@/components/pixel/PixelCard";
import { PixelButton } from "@/components/pixel/PixelButton";
import { PixelBadge } from "@/components/pixel/PixelBadge";
import { PixelSelect } from "@/components/pixel/PixelInput";

interface LockInTimerClientProps {
  tabToleranceSeconds: number;
  afkIntervalMinutes: number;
  dailyStreakMinMinutes: number;
  todayMinutes: number;
  last7Days: { label: string; minutes: number }[];
  subjectBreakdown: { subject: string; minutes: number }[];
}

export function LockInTimerClient({
  tabToleranceSeconds,
  afkIntervalMinutes,
  dailyStreakMinMinutes,
  todayMinutes,
  last7Days,
  subjectBreakdown,
}: LockInTimerClientProps) {
  const router = useRouter();
  const store = useLockInStore();

  const [selectedSubject, setSelectedSubject] = useState(store.subject || "PU");
  const [displaySeconds, setDisplaySeconds] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [afkCountdown, setAfkCountdown] = useState(60);
  const [tabCountdown, setTabCountdown] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [summaryBanner, setSummaryBanner] = useState<{
    type: "success" | "aborted";
    title: string;
    detail: string;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const finishingRef = useRef(false);

  const computeCurrentElapsedSeconds = useCallback(() => {
    const state = useLockInStore.getState();
    if (state.status === "idle") return 0;
    const activeSegment =
      state.status === "running" && state.lastResumeAtMs
        ? Math.max(0, Date.now() - state.lastResumeAtMs)
        : 0;
    return Math.floor((state.accumulatedMs + activeSegment) / 1000);
  }, []);

  const handleFinalizeSession = useCallback(
    async (
      finalStatus:
        | "completed"
        | "aborted_tab_switch"
        | "aborted_afk"
        | "cancelled",
      reasonText?: string
    ) => {
      if (finishingRef.current) return;
      finishingRef.current = true;
      setSaving(true);

      const currentState = useLockInStore.getState();
      const elapsedSec = computeCurrentElapsedSeconds();

      if (finalStatus === "completed") {
        currentState.completeSession();
      } else {
        currentState.abortSession(reasonText ?? "Sesi dihentikan.");
      }

      const res = await finishLockInSessionAction({
        sessionId: currentState.sessionId,
        subject: currentState.subject,
        durationSeconds: elapsedSec,
        status: finalStatus,
        afkChecksPassed: currentState.afkChecksPassed,
        tabSwitches: currentState.tabSwitches,
      });

      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }

      if (finalStatus === "completed") {
        setSummaryBanner({
          type: "success",
          title: `Sesi Lock-in Selesai! (+${res.xpEarned ?? 0} XP)`,
          detail: res.streakUpdated
            ? `Selamat! Streak harianmu naik menjadi ${res.newStreak} hari!`
            : `Total fokus tercatat ${Math.floor(elapsedSec / 60)} menit ${elapsedSec % 60} detik.`,
        });
      } else {
        setSummaryBanner({
          type: "aborted",
          title: "Sesi Lock-in Dihentikan",
          detail:
            reasonText ??
            "Sesi dibatalkan karena melanggar batas fokus atau tidak merespons.",
        });
      }

      useLockInStore.getState().resetSession();
      setDisplaySeconds(0);
      setSaving(false);
      finishingRef.current = false;
      router.refresh();
    },
    [computeCurrentElapsedSeconds, router]
  );

  // Main timestamp-based ticker + Anti-AFK check every afkIntervalMinutes
  useEffect(() => {
    if (store.status !== "running" && store.status !== "paused_afk") {
      return;
    }

    const tick = () => {
      const s = useLockInStore.getState();
      setDisplaySeconds(computeCurrentElapsedSeconds());

      if (s.status === "running" && s.lastAfkPromptAtMs) {
        const sinceLastAfkMs = Date.now() - s.lastAfkPromptAtMs;
        if (sinceLastAfkMs >= afkIntervalMinutes * 60 * 1000) {
          s.triggerAfkPause();
          setAfkCountdown(60);
        }
      }

      if (s.hiddenSinceMs !== null) {
        const hiddenSec = Math.floor((Date.now() - s.hiddenSinceMs) / 1000);
        const remaining = Math.max(0, tabToleranceSeconds - hiddenSec);
        setTabCountdown(remaining);
        if (hiddenSec > tabToleranceSeconds) {
          handleFinalizeSession(
            "aborted_tab_switch",
            `Kamu meninggalkan tab selama ${hiddenSec} detik (melebihi toleransi ${tabToleranceSeconds} detik).`
          );
        }
      } else {
        setTabCountdown(null);
      }
    };

    tick();
    const intervalId = setInterval(tick, 500);
    return () => clearInterval(intervalId);
  }, [
    store.status,
    afkIntervalMinutes,
    tabToleranceSeconds,
    computeCurrentElapsedSeconds,
    handleFinalizeSession,
  ]);

  // Anti-AFK 60s countdown modal timer
  useEffect(() => {
    if (store.status !== "paused_afk") return;
    const id = setInterval(() => {
      setAfkCountdown((prev) => {
        if (prev <= 1) {
          handleFinalizeSession(
            "aborted_afk",
            "Konfirmasi keaktifan tidak direspons dalam 60 detik."
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [store.status, handleFinalizeSession]);

  // Visibility API tab-switch detection
  useEffect(() => {
    const onVisibilityChange = () => {
      const s = useLockInStore.getState();
      if (s.status !== "running") return;

      if (document.hidden) {
        s.markHidden(Date.now());
        s.incrementTabSwitch();
      } else if (s.hiddenSinceMs !== null) {
        const hiddenSec = Math.floor((Date.now() - s.hiddenSinceMs) / 1000);
        if (hiddenSec > tabToleranceSeconds) {
          handleFinalizeSession(
            "aborted_tab_switch",
            `Kamu berpindah tab selama ${hiddenSec} detik (batas toleransi ${tabToleranceSeconds} detik).`
          );
        } else {
          s.clearHidden();
        }
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [tabToleranceSeconds, handleFinalizeSession]);

  // Track Fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await (containerRef.current ?? document.documentElement).requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen not supported on iOS Safari PWA; fail silently
    }
  }

  async function handleStart() {
    setSummaryBanner(null);
    setSaving(true);
    const res = await startLockInSessionAction(selectedSubject);
    if (!res.ok || !res.sessionId) {
      setSummaryBanner({
        type: "aborted",
        title: "Gagal Memulai Sesi",
        detail: res.error ?? "Coba muat ulang halaman.",
      });
      setSaving(false);
      return;
    }
    store.startSession(res.sessionId, selectedSubject);
    setSaving(false);
  }

  const maxBarMinutes = Math.max(
    30,
    ...last7Days.map((d) => d.minutes)
  );

  const isRunning = store.status === "running" || store.status === "paused_afk";

  return (
    <div ref={containerRef} className="space-y-5">
      {/* Transparent Web Limitation Notice */}
      <PixelCard variant="sky" padding="sm">
        <div className="flex items-start gap-2.5 text-xs text-[#102542]">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#102542]" />
          <p>
            <strong>Catatan PWA Web:</strong> Berani PTN versi web tidak dapat
            memblokir notifikasi atau aplikasi lain di HP-mu secara paksa.
            Namun perpindahan tab &gt; {tabToleranceSeconds} detik dan
            ketidakaktifan tiap {afkIntervalMinutes} menit akan menghentikan sesi
            otomatis.
          </p>
        </div>
      </PixelCard>

      {summaryBanner && (
        <PixelCard
          variant={summaryBanner.type === "success" ? "green" : "white"}
          thickBorder
          className={
            summaryBanner.type === "aborted" ? "bg-[#FFE3EA]" : undefined
          }
        >
          <div className="flex items-start gap-3">
            {summaryBanner.type === "success" ? (
              <CheckCircle2 className="h-6 w-6 shrink-0 text-[#102542]" />
            ) : (
              <AlertTriangle className="h-6 w-6 shrink-0 text-[#FF5E7E]" />
            )}
            <div>
              <h2 className="font-pixel text-lg font-bold">
                {summaryBanner.title}
              </h2>
              <p className="text-sm">{summaryBanner.detail}</p>
            </div>
          </div>
        </PixelCard>
      )}

      {/* Main Timer Console */}
      <PixelCard variant="navy" thickBorder padding="lg" className="text-white">
        <div className="flex items-center justify-between gap-2">
          <PixelBadge variant={isRunning ? "green" : "gold"}>
            {isRunning ? `FOKUS: ${store.subject}` : "SIAP LOCK-IN"}
          </PixelBadge>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="font-pixel inline-flex items-center gap-1.5 border-2 border-[#00E5FF] bg-[#1A3761] px-2.5 py-1 text-xs font-bold text-[#00E5FF] hover:bg-[#00E5FF] hover:text-[#102542] cursor-pointer"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" /> Keluar Layar Penuh
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" /> Layar Penuh
              </>
            )}
          </button>
        </div>

        <div className="my-6 text-center">
          <p className="font-pixel text-6xl sm:text-7xl font-bold tracking-wider text-[#FFD166]">
            {formatTimerClock(isRunning ? displaySeconds : 0)}
          </p>
          <p className="mt-2 text-xs text-white/75">
            {isRunning
              ? `Cek AFK lulus: ${store.afkChecksPassed} • Pindah tab tercatat: ${store.tabSwitches}`
              : `Target streak harian: minimal ${dailyStreakMinMinutes} menit fokus`}
          </p>
          {tabCountdown !== null && (
            <p className="mt-2 inline-block border-2 border-[#FF5E7E] bg-[#FF5E7E] px-3 py-1 font-pixel text-xs font-bold text-white">
              Peringatan pindah tab! Sisa toleransi {tabCountdown} detik
            </p>
          )}
        </div>

        {!isRunning ? (
          <div className="space-y-4">
            <div>
              <label className="font-pixel mb-1.5 block text-sm font-bold text-[#00E5FF]">
                Pilih Mata Pelajaran / Subtes SNBT
              </label>
              <PixelSelect
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
              >
                {LOCKIN_SUBJECT_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </PixelSelect>
            </div>

            <PixelButton
              type="button"
              variant="gold"
              size="lg"
              fullWidth
              disabled={saving}
              onClick={handleStart}
            >
              <Play className="h-5 w-5 fill-[#102542]" />
              {saving ? "Memulai Sesi..." : "Mulai Sesi Lock-in"}
            </PixelButton>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <PixelButton
              type="button"
              variant="green"
              size="lg"
              disabled={saving}
              onClick={() => handleFinalizeSession("completed")}
            >
              <Sparkles className="h-5 w-5" />
              {saving ? "Menyimpan..." : "Selesai & Klaim XP"}
            </PixelButton>
            <PixelButton
              type="button"
              variant="coral"
              size="lg"
              disabled={saving}
              onClick={() =>
                handleFinalizeSession(
                  "cancelled",
                  "Kamu membatalkan sesi sebelum selesai."
                )
              }
            >
              <Square className="h-4 w-4 fill-white" />
              Batalkan Sesi
            </PixelButton>
          </div>
        )}
      </PixelCard>

      {/* Anti-AFK Modal */}
      {store.status === "paused_afk" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#102542]/80 p-4">
          <PixelCard variant="gold" thickBorder className="max-w-md w-full space-y-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center border-2 border-[#102542] bg-white">
              <Flame className="h-8 w-8 text-[#FF5E7E]" />
            </div>
            <h2 className="font-pixel text-2xl font-bold">
              Masih Fokus Belajar?
            </h2>
            <p className="text-sm font-medium">
              Konfirmasi kehadiranmu untuk melanjutkan timer Lock-in. Sesi akan
              berhenti otomatis dalam{" "}
              <strong className="font-pixel text-lg">{afkCountdown} detik</strong>.
            </p>
            <PixelButton
              type="button"
              variant="green"
              size="lg"
              fullWidth
              onClick={() => store.confirmAfkCheck()}
            >
              Ya, Saya Masih Fokus!
            </PixelButton>
          </PixelCard>
        </div>
      )}

      {/* Study Stats Section */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* 7-day Bar Chart */}
        <PixelCard variant="white" thickBorder>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-pixel text-lg font-bold">
              Statistik 7 Hari Terakhir
            </h2>
            <PixelBadge variant="cyan">Hari ini: {todayMinutes} mnt</PixelBadge>
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4">
            {last7Days.map((day) => {
              const heightPct = Math.max(
                6,
                Math.round((day.minutes / maxBarMinutes) * 100)
              );
              return (
                <div
                  key={day.label}
                  className="flex flex-col items-center justify-end h-full gap-1"
                >
                  <span className="font-pixel text-[11px] font-bold">
                    {day.minutes}m
                  </span>
                  <div className="w-full flex-1 flex items-end">
                    <div
                      className="w-full border-2 border-[#102542] bg-[#06D6A0]"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="font-pixel text-[11px] font-bold text-[#102542]/75">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </PixelCard>

        {/* Per Subject Stats */}
        <PixelCard variant="white" thickBorder>
          <h2 className="font-pixel text-lg font-bold mb-3">
            Akumulasi Jam Belajar per Mapel
          </h2>
          {subjectBreakdown.length === 0 ? (
            <p className="text-sm text-[#102542]/70 py-6 text-center">
              Belum ada sesi Lock-in selesai. Mulai sesi pertamamu sekarang!
            </p>
          ) : (
            <div className="space-y-2.5">
              {subjectBreakdown.map((item) => (
                <div
                  key={item.subject}
                  className="flex items-center justify-between border-2 border-[#102542] bg-[#F7FCFF] px-3 py-2"
                >
                  <span className="font-pixel text-sm font-bold">
                    {item.subject}
                  </span>
                  <span className="font-pixel text-sm font-bold text-[#102542]">
                    {item.minutes >= 60
                      ? `${Math.floor(item.minutes / 60)}j ${item.minutes % 60}m`
                      : `${item.minutes} menit`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </PixelCard>
      </div>
    </div>
  );
}
