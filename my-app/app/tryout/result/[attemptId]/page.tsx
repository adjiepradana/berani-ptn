import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Lock,
  Crown,
  BarChart3,
} from "lucide-react";
import { requireStudentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SUBTEST_MAP, getEffectiveSubscription } from "@/lib/constants";
import type {
  ExamAttempt,
  OptionKey,
  Question,
  SubtestCode,
  SubtestScoreBreakdown,
} from "@/lib/types";
import { StudentShell } from "@/components/layout/StudentShell";
import { PixelCard } from "@/components/pixel/PixelCard";
import { PixelBadge } from "@/components/pixel/PixelBadge";
import { PixelButton } from "@/components/pixel/PixelButton";
import { PixelProgress } from "@/components/pixel/PixelProgress";
import { MathText } from "@/components/pixel/MathText";

export const metadata = {
  title: "Hasil & Pembahasan Tryout",
};

export default async function TryoutResultPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;
  const profile = await requireStudentProfile();
  const sub = getEffectiveSubscription(profile);
  const supabase = await createClient();

  const { data: attemptData } = await supabase
    .from("exam_attempts")
    .select("*, exam_packages(id, title, type)")
    .eq("id", attemptId)
    .single();

  if (!attemptData) {
    redirect("/tryout");
  }

  // Ownership check (admins can also inspect)
  if (attemptData.user_id !== profile.id && profile.role !== "admin") {
    redirect("/tryout");
  }

  if (attemptData.status !== "submitted") {
    redirect(`/tryout/${attemptData.package_id}`);
  }

  const attempt = attemptData as ExamAttempt & {
    exam_packages: { id: string; title: string; type: string } | null;
  };

  const { data: questionsData } = await supabase
    .from("questions")
    .select("*")
    .eq("package_id", attempt.package_id)
    .eq("is_verified", true)
    .order("order_index", { ascending: true });

  const questions = (questionsData ?? []) as Question[];

  const { data: answerRows } = await supabase.rpc(
    "get_exam_result_explanations",
    {
      p_attempt_id: attemptId,
    }
  );

  const answerMap = new Map<
    string,
    { correct_option: OptionKey; explanation_text: string }
  >();
  for (const row of answerRows ?? []) {
    answerMap.set(row.question_id, {
      correct_option: row.correct_option as OptionKey,
      explanation_text: row.explanation_text,
    });
  }

  const hasFullExplanations = sub.isActivePaidOrTrial || profile.role === "admin";
  const subtestBreakdowns = Object.values(
    (attempt.subtest_scores ?? {}) as Record<string, SubtestScoreBreakdown>
  );

  return (
    <StudentShell profile={profile}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/tryout">
            <PixelButton variant="white" size="sm">
              <ArrowLeft className="h-4 w-4" /> Daftar Paket
            </PixelButton>
          </Link>
          <PixelBadge variant="navy">ESTIMASI SKOR UTBK-SNBT</PixelBadge>
        </div>

        {/* Summary Score Hero */}
        <PixelCard variant="navy" thickBorder padding="lg" className="text-white">
          <div className="grid gap-5 md:grid-cols-12 md:items-center">
            <div className="md:col-span-6 space-y-2">
              <PixelBadge variant="gold">
                {attempt.exam_packages?.type === "diagnostic"
                  ? "HASIL DIAGNOSTIK"
                  : "HASIL TRYOUT"}
              </PixelBadge>
              <h1 className="font-pixel text-2xl sm:text-3xl font-bold text-white">
                {attempt.exam_packages?.title ?? "Hasil Ujian"}
              </h1>
              <p className="text-xs text-white/75">
                Skor merupakan estimasi berbobot internal Berani PTN (skala
                200–1000) untuk memetakan progres belajarmu.
              </p>
            </div>

            <div className="md:col-span-6 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              <div className="border-2 border-[#FFD166] bg-[#1A3761] p-3">
                <p className="font-pixel text-[11px] text-[#FFD166]">
                  ESTIMASI SKOR
                </p>
                <p className="font-pixel text-3xl font-bold text-[#FFD166]">
                  {Math.round(Number(attempt.score_total ?? 0))}
                </p>
              </div>
              <div className="border-2 border-[#06D6A0] bg-[#1A3761] p-3">
                <p className="font-pixel text-[11px] text-[#06D6A0]">BENAR</p>
                <p className="font-pixel text-3xl font-bold text-[#06D6A0]">
                  {attempt.correct_count}
                </p>
              </div>
              <div className="border-2 border-[#FF5E7E] bg-[#1A3761] p-3">
                <p className="font-pixel text-[11px] text-[#FF5E7E]">SALAH</p>
                <p className="font-pixel text-3xl font-bold text-[#FF5E7E]">
                  {attempt.wrong_count}
                </p>
              </div>
              <div className="border-2 border-white/40 bg-[#1A3761] p-3">
                <p className="font-pixel text-[11px] text-white/80">KOSONG</p>
                <p className="font-pixel text-3xl font-bold text-white">
                  {attempt.empty_count}
                </p>
              </div>
            </div>
          </div>
        </PixelCard>

        {/* Peta Kekuatan & Kelemahan */}
        <PixelCard variant="white" thickBorder className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-[#102542]" />
              <h2 className="font-pixel text-xl font-bold">
                Peta Kekuatan & Kelemahan per Subtes
              </h2>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {subtestBreakdowns.map((item) => {
              const info = SUBTEST_MAP[item.subtest as SubtestCode];
              const strength =
                item.accuracy >= 70
                  ? { label: "KUAT", badge: "green" as const, bar: "green" as const }
                  : item.accuracy >= 45
                    ? { label: "CUKUP", badge: "gold" as const, bar: "gold" as const }
                    : {
                        label: "PERLU LATIHAN",
                        badge: "coral" as const,
                        bar: "coral" as const,
                      };

              return (
                <div
                  key={item.subtest}
                  className="border-2 border-[#102542] bg-[#F7FCFF] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-pixel text-base font-bold">
                        {item.subtest} — {info?.shortName ?? item.subtest}
                      </span>
                      <p className="text-xs text-[#102542]/75">
                        Benar {item.correct}/{item.total} • Estimasi Skor{" "}
                        <strong>{item.score}</strong>
                      </p>
                    </div>
                    <PixelBadge variant={strength.badge}>
                      {strength.label}
                    </PixelBadge>
                  </div>
                  <PixelProgress
                    value={item.accuracy}
                    max={100}
                    color={strength.bar}
                    height="sm"
                    showPercent
                  />
                </div>
              );
            })}
          </div>
        </PixelCard>

        {/* Questions & Pembahasan */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-pixel text-2xl font-bold">
              Pembahasan Soal ({questions.length} Soal)
            </h2>
            {!hasFullExplanations && (
              <PixelBadge variant="coral">
                GRATIS: TERBUKA 3 SOAL AWAL
              </PixelBadge>
            )}
          </div>

          {questions.map((q, idx) => {
            const unlocked = hasFullExplanations || idx < 3;
            const userChoice = attempt.answers?.[q.id];
            const ans = unlocked ? answerMap.get(q.id) : undefined;
            const isCorrect =
              unlocked && ans && userChoice === ans.correct_option;
            const isEmpty = !userChoice;

            return (
              <PixelCard
                key={q.id}
                variant="white"
                thickBorder
                className="space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <PixelBadge variant="navy">SOAL #{idx + 1}</PixelBadge>
                    <PixelBadge variant="cyan">{q.subtest}</PixelBadge>
                    <span className="text-xs font-bold text-[#102542]/75">
                      {q.topic}
                    </span>
                  </div>

                  {unlocked && ans && (
                    <span
                      className={`font-pixel inline-flex items-center gap-1 text-sm font-bold ${
                        isEmpty
                          ? "text-[#102542]/70"
                          : isCorrect
                            ? "text-[#049A73]"
                            : "text-[#E03558]"
                      }`}
                    >
                      {isEmpty ? (
                        <>
                          <MinusCircle className="h-4 w-4" /> Tidak Dijawab
                        </>
                      ) : isCorrect ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" /> Benar ({userChoice})
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4" /> Salah (Pilih{" "}
                          {userChoice}, Kunci {ans.correct_option})
                        </>
                      )}
                    </span>
                  )}
                </div>

                {q.image_url && (
                  <img
                    src={q.image_url}
                    alt={`Soal ${idx + 1}`}
                    className="max-h-60 border-2 border-[#102542] object-contain"
                  />
                )}

                <div className="text-sm sm:text-base">
                  <MathText text={q.question_text} />
                </div>

                {unlocked && ans ? (
                  <div className="border-2 border-[#102542] bg-[#DCFCF2] p-3.5 space-y-1.5">
                    <p className="font-pixel text-sm font-bold text-[#102542]">
                      Kunci Jawaban: {ans.correct_option} — Pembahasan:
                    </p>
                    <div className="text-sm text-[#102542]/90">
                      <MathText
                        text={
                          ans.explanation_text ||
                          "Pembahasan belum ditambahkan untuk soal ini."
                        }
                      />
                    </div>
                  </div>
                ) : (
                  <div className="relative overflow-hidden border-2 border-[#102542] bg-[#FFF5D6] p-4">
                    <div className="blur-sm select-none text-sm text-[#102542]/50">
                      Pembahasan lengkap dan langkah penyelesaian rumus soal ini
                      tersedia untuk pengguna Trial 7 Hari atau Paket Premium.
                    </div>
                    <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t-2 border-dashed border-[#102542]/25 pt-3">
                      <span className="font-pixel inline-flex items-center gap-1.5 text-sm font-bold">
                        <Lock className="h-4 w-4" /> Pembahasan Terkunci (Paket
                        Gratis)
                      </span>
                      <Link href="/upgrade">
                        <PixelButton variant="gold" size="sm">
                          <Crown className="h-4 w-4" /> Upgrade Premium
                        </PixelButton>
                      </Link>
                    </div>
                  </div>
                )}
              </PixelCard>
            );
          })}
        </section>
      </div>
    </StudentShell>
  );
}
