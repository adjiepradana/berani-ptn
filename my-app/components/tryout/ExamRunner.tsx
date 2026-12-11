"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Flag,
  Grid,
  Send,
  Clock,
  Save,
  X,
} from "lucide-react";
import type {
  ExamAttempt,
  ExamPackage,
  Question,
  SubtestCode,
} from "@/lib/types";
import { SUBTEST_MAP, formatTimerClock } from "@/lib/constants";
import { useExamAttemptStore } from "@/stores/useExamAttemptStore";
import {
  syncExamProgressAction,
  submitExamAttempt,
} from "@/app/tryout/actions";
import { PixelCard } from "@/components/pixel/PixelCard";
import { PixelButton } from "@/components/pixel/PixelButton";
import { PixelBadge } from "@/components/pixel/PixelBadge";
import { MathText } from "@/components/pixel/MathText";

interface ExamRunnerProps {
  examPackage: ExamPackage;
  questions: Question[];
  attempt: ExamAttempt;
}

export function ExamRunner({
  examPackage,
  questions,
  attempt,
}: ExamRunnerProps) {
  const router = useRouter();
  const {
    drafts,
    initDraft,
    setAnswer,
    clearAnswer,
    toggleFlag,
    setNavigation,
    tickSubtestTimer,
    markSynced,
    removeDraft,
  } = useExamAttemptStore();

  const availableSubtests = useMemo(() => {
    const seen: SubtestCode[] = [];
    for (const q of questions) {
      if (!seen.includes(q.subtest)) seen.push(q.subtest);
    }
    return seen;
  }, [questions]);

  const initialSubtest: SubtestCode =
    (attempt.current_subtest as SubtestCode) || availableSubtests[0] || "PU";

  // Build default timers in seconds from subtest_durations (minutes)
  const defaultRemainingSeconds = useMemo(() => {
    const map: Record<string, number> = {};
    for (const sub of availableSubtests) {
      const serverSec = attempt.subtest_remaining_seconds?.[sub];
      if (typeof serverSec === "number") {
        map[sub] = serverSec;
      } else {
        const mins = examPackage.subtest_durations?.[sub] ?? 20;
        map[sub] = mins * 60;
      }
    }
    return map;
  }, [availableSubtests, attempt.subtest_remaining_seconds, examPackage.subtest_durations]);

  useEffect(() => {
    initDraft({
      attemptId: attempt.id,
      packageId: examPackage.id,
      answers: attempt.answers ?? {},
      flaggedQuestions: attempt.flagged_questions ?? [],
      currentSubtest: initialSubtest,
      currentIndex: 0,
      subtestRemainingSeconds: defaultRemainingSeconds,
      lastSyncedAt: null,
    });
  }, [
    attempt.id,
    attempt.answers,
    attempt.flagged_questions,
    examPackage.id,
    initialSubtest,
    defaultRemainingSeconds,
    initDraft,
  ]);

  const draft = drafts[attempt.id];
  const currentSubtest = draft?.currentSubtest ?? initialSubtest;
  const subtestQuestions = useMemo(
    () => questions.filter((q) => q.subtest === currentSubtest),
    [questions, currentSubtest]
  );

  const safeIndex = Math.min(
    Math.max(0, draft?.currentIndex ?? 0),
    Math.max(0, subtestQuestions.length - 1)
  );
  const currentQuestion = subtestQuestions[safeIndex];

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const autoSubmittingRef = useRef(false);

  const handleSyncToServer = useCallback(async () => {
    const latest = useExamAttemptStore.getState().drafts[attempt.id];
    if (!latest) return;
    setSyncing(true);
    await syncExamProgressAction({
      attemptId: attempt.id,
      answers: latest.answers,
      flaggedQuestions: latest.flaggedQuestions,
      currentSubtest: latest.currentSubtest,
      subtestRemainingSeconds: latest.subtestRemainingSeconds,
    });
    markSynced(attempt.id);
    setSyncing(false);
  }, [attempt.id, markSynced]);

  const handleFinalSubmit = useCallback(async () => {
    if (autoSubmittingRef.current) return;
    autoSubmittingRef.current = true;
    setSubmitting(true);
    setErrorMsg(null);

    const latest = useExamAttemptStore.getState().drafts[attempt.id];
    const res = await submitExamAttempt({
      attemptId: attempt.id,
      answers: latest?.answers ?? {},
      flaggedQuestions: latest?.flaggedQuestions ?? [],
    });

    if (!res.ok) {
      setErrorMsg(res.error ?? "Gagal mengumpulkan ujian.");
      setSubmitting(false);
      autoSubmittingRef.current = false;
      return;
    }

    removeDraft(attempt.id);
    router.push(`/tryout/result/${attempt.id}`);
    router.refresh();
  }, [attempt.id, removeDraft, router]);

  // Countdown tick every second for active subtest
  useEffect(() => {
    if (!draft) return;
    const id = setInterval(() => {
      const latest = useExamAttemptStore.getState().drafts[attempt.id];
      if (!latest) return;
      const sec = latest.subtestRemainingSeconds[latest.currentSubtest] ?? 0;
      if (sec <= 1) {
        // Advance to next subtest with remaining time, or auto-submit if none left
        const currentPos = availableSubtests.indexOf(latest.currentSubtest);
        const nextSub = availableSubtests[currentPos + 1];
        if (nextSub) {
          setNavigation(attempt.id, nextSub, 0);
        } else {
          handleFinalSubmit();
        }
      } else {
        tickSubtestTimer(attempt.id, latest.currentSubtest);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [
    draft,
    attempt.id,
    availableSubtests,
    setNavigation,
    tickSubtestTimer,
    handleFinalSubmit,
  ]);

  // Periodic sync to Supabase every 15 seconds
  useEffect(() => {
    const id = setInterval(() => {
      handleSyncToServer();
    }, 15000);
    return () => clearInterval(id);
  }, [handleSyncToServer]);

  if (!draft || !currentQuestion) {
    return (
      <div className="p-6 text-center font-pixel text-lg">
        Memuat ruang ujian...
      </div>
    );
  }

  const remainingSeconds =
    draft.subtestRemainingSeconds[currentSubtest] ?? 0;
  const selectedOption = draft.answers[currentQuestion.id];
  const isFlagged = draft.flaggedQuestions.includes(currentQuestion.id);

  const answeredCount = Object.keys(draft.answers).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#EBF7FC]">
      {/* Sticky Exam Header */}
      <header className="sticky top-0 z-30 border-b-4 border-[#102542] bg-[#102542] text-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
          <div className="min-w-0">
            <p className="font-pixel text-xs font-bold text-[#00E5FF] truncate">
              {examPackage.title}
            </p>
            <p className="font-pixel text-sm sm:text-base font-bold text-white truncate">
              {currentSubtest} — {SUBTEST_MAP[currentSubtest]?.shortName}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className={`font-pixel flex items-center gap-1.5 border-2 px-2.5 py-1 text-base font-bold ${
                remainingSeconds <= 60
                  ? "border-[#FF5E7E] bg-[#FF5E7E] text-white"
                  : "border-[#FFD166] bg-[#1A3761] text-[#FFD166]"
              }`}
            >
              <Clock className="h-4 w-4" />
              {formatTimerClock(remainingSeconds)}
            </div>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="font-pixel inline-flex items-center gap-1 border-2 border-white bg-[#1A3761] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-white hover:text-[#102542] cursor-pointer"
            >
              <Grid className="h-4 w-4" />
              <span className="hidden sm:inline">Nomor</span>
            </button>
          </div>
        </div>

        {/* Subtest switcher */}
        <div className="mx-auto max-w-4xl flex gap-1.5 overflow-x-auto px-3 pb-2.5 sm:px-6">
          {availableSubtests.map((sub) => {
            const active = sub === currentSubtest;
            return (
              <button
                key={sub}
                type="button"
                onClick={() => {
                  setNavigation(attempt.id, sub, 0);
                  handleSyncToServer();
                }}
                className={`font-pixel shrink-0 border-2 px-2.5 py-1 text-xs font-bold cursor-pointer ${
                  active
                    ? "border-[#FFD166] bg-[#FFD166] text-[#102542]"
                    : "border-white/30 bg-[#1A3761] text-white/85 hover:border-[#00E5FF]"
                }`}
              >
                {sub} ({formatTimerClock(draft.subtestRemainingSeconds[sub] ?? 0)})
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Question Area */}
      <main className="mx-auto w-full max-w-4xl flex-1 px-3 py-5 pb-28 sm:px-6 space-y-4">
        {errorMsg && (
          <div className="border-2 border-[#102542] bg-[#FF5E7E] p-3 text-sm font-bold text-white">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PixelBadge variant="navy">
              SOAL {safeIndex + 1} / {subtestQuestions.length}
            </PixelBadge>
            <PixelBadge variant="cyan">{currentQuestion.topic}</PixelBadge>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#102542]/75">
            <Save className="h-3.5 w-3.5" />
            <span>
              {syncing
                ? "Menyinkronkan..."
                : `Tersimpan lokal (${answeredCount}/${questions.length})`}
            </span>
          </div>
        </div>

        <PixelCard variant="white" thickBorder padding="lg" className="space-y-5">
          {/* Question Image if present */}
          {currentQuestion.image_url && (
            <div className="border-2 border-[#102542] bg-[#F7FCFF] p-2">
              <img
                src={currentQuestion.image_url}
                alt={`Ilustrasi soal ${safeIndex + 1}`}
                className="max-h-72 mx-auto object-contain"
              />
            </div>
          )}

          {/* Question Text in Plus Jakarta Sans + KaTeX */}
          <div className="text-base sm:text-lg text-[#102542]">
            <MathText text={currentQuestion.question_text} />
          </div>

          {/* Options A-E */}
          <div className="space-y-2.5">
            {currentQuestion.options.map((opt) => {
              const isSelected = selectedOption === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    if (isSelected) {
                      clearAnswer(attempt.id, currentQuestion.id);
                    } else {
                      setAnswer(attempt.id, currentQuestion.id, opt.key);
                    }
                  }}
                  className={`w-full flex items-start gap-3 border-2 border-[#102542] p-3.5 text-left transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[#FFD166] shadow-[4px_4px_0px_#102542]"
                      : "bg-white hover:bg-[#E6F7FD] shadow-[2px_2px_0px_#102542]"
                  }`}
                >
                  <span
                    className={`font-pixel flex h-7 w-7 shrink-0 items-center justify-center border-2 border-[#102542] text-sm font-bold ${
                      isSelected ? "bg-[#102542] text-[#FFD166]" : "bg-[#F0FAFF]"
                    }`}
                  >
                    {opt.key}
                  </span>
                  <div className="flex-1 text-sm sm:text-base pt-0.5">
                    <MathText text={opt.text} />
                  </div>
                </button>
              );
            })}
          </div>
        </PixelCard>
      </main>

      {/* Bottom Sticky Action Bar */}
      <footer className="fixed bottom-0 left-0 right-0 z-30 border-t-4 border-[#102542] bg-white px-3 py-2.5 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2">
          <PixelButton
            type="button"
            variant="white"
            size="sm"
            disabled={safeIndex === 0}
            onClick={() =>
              setNavigation(attempt.id, currentSubtest, safeIndex - 1)
            }
          >
            <ChevronLeft className="h-4 w-4" /> Sebelumnya
          </PixelButton>

          <button
            type="button"
            onClick={() => toggleFlag(attempt.id, currentQuestion.id)}
            className={`font-pixel inline-flex items-center gap-1.5 border-2 border-[#102542] px-3 py-1.5 text-xs sm:text-sm font-bold cursor-pointer ${
              isFlagged
                ? "bg-[#FFD166] text-[#102542]"
                : "bg-white text-[#102542] hover:bg-[#FFF5D6]"
            }`}
          >
            <Flag className="h-4 w-4" />
            <span>{isFlagged ? "Ragu" : "Tandai Ragu"}</span>
          </button>

          {safeIndex < subtestQuestions.length - 1 ? (
            <PixelButton
              type="button"
              variant="cyan"
              size="sm"
              onClick={() =>
                setNavigation(attempt.id, currentSubtest, safeIndex + 1)
              }
            >
              Berikutnya <ChevronRight className="h-4 w-4" />
            </PixelButton>
          ) : (
            <PixelButton
              type="button"
              variant="green"
              size="sm"
              onClick={() => setConfirmSubmitOpen(true)}
            >
              <Send className="h-4 w-4" /> Kumpulkan
            </PixelButton>
          )}
        </div>
      </footer>

      {/* Question Number Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#102542]/75 p-3">
          <PixelCard variant="white" thickBorder className="w-full max-w-lg max-h-[85vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-pixel text-xl font-bold">
                Navigasi Soal ({currentSubtest})
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="border-2 border-[#102542] p-1 hover:bg-[#FFE3EA] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-3 text-xs font-bold">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-4 w-4 border-2 border-[#102542] bg-[#06D6A0]" />
                Sudah dijawab
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-4 w-4 border-2 border-[#102542] bg-[#FFD166]" />
                Ragu-ragu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-4 w-4 border-2 border-[#102542] bg-white" />
                Belum dijawab
              </span>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
              {subtestQuestions.map((q, idx) => {
                const answered = Boolean(draft.answers[q.id]);
                const flagged = draft.flaggedQuestions.includes(q.id);
                const isCurrent = idx === safeIndex;

                let bg = "bg-white";
                if (flagged) bg = "bg-[#FFD166]";
                else if (answered) bg = "bg-[#06D6A0]";

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setNavigation(attempt.id, currentSubtest, idx);
                      setDrawerOpen(false);
                    }}
                    className={`font-pixel h-10 border-2 border-[#102542] text-sm font-bold cursor-pointer ${bg} ${
                      isCurrent ? "ring-4 ring-[#00E5FF]" : ""
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <PixelButton
              type="button"
              variant="gold"
              fullWidth
              onClick={() => {
                setDrawerOpen(false);
                setConfirmSubmitOpen(true);
              }}
            >
              <Send className="h-4 w-4" /> Kumpulkan Ujian Sekarang
            </PixelButton>
          </PixelCard>
        </div>
      )}

      {/* Confirm Submit Modal */}
      {confirmSubmitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#102542]/80 p-4">
          <PixelCard variant="white" thickBorder className="w-full max-w-md space-y-4">
            <h2 className="font-pixel text-2xl font-bold">
              Kumpulkan Jawaban Ujian?
            </h2>
            <p className="text-sm text-[#102542]/85">
              Kamu telah menjawab{" "}
              <strong>
                {answeredCount} dari {questions.length}
              </strong>{" "}
              soal. Setelah dikumpulkan, jawaban akan dinilai di server dan tidak
              dapat diubah lagi.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <PixelButton
                type="button"
                variant="white"
                onClick={() => setConfirmSubmitOpen(false)}
                disabled={submitting}
              >
                Periksa Lagi
              </PixelButton>
              <PixelButton
                type="button"
                variant="green"
                onClick={handleFinalSubmit}
                disabled={submitting}
              >
                {submitting ? "Menilai..." : "Ya, Kumpulkan!"}
              </PixelButton>
            </div>
          </PixelCard>
        </div>
      )}
    </div>
  );
}
