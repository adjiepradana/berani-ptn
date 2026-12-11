import Link from "next/link";
import {
  FileSpreadsheet,
  Lock,
  Play,
  CheckCircle2,
  Crown,
  Sparkles,
} from "lucide-react";
import { requireStudentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getEffectiveSubscription } from "@/lib/constants";
import { StudentShell } from "@/components/layout/StudentShell";
import { PixelCard } from "@/components/pixel/PixelCard";
import { PixelBadge } from "@/components/pixel/PixelBadge";
import { PixelButton } from "@/components/pixel/PixelButton";

export const metadata = {
  title: "Tes Diagnostik & Tryout",
};

export default async function TryoutListPage() {
  const profile = await requireStudentProfile();
  const sub = getEffectiveSubscription(profile);
  const supabase = await createClient();

  const { data: packages } = await supabase
    .from("exam_packages")
    .select("id, title, description, type, access_tier, subtest_durations, created_at")
    .eq("is_published", true)
    .order("type", { ascending: true })
    .order("created_at", { ascending: true });

  const { data: attempts } = await supabase
    .from("exam_attempts")
    .select("id, package_id, status, score_total, submitted_at")
    .eq("user_id", profile.id)
    .order("started_at", { ascending: false });

  const { data: qCounts } = await supabase
    .from("questions")
    .select("package_id")
    .eq("is_verified", true);

  const countMap = new Map<string, number>();
  for (const row of qCounts ?? []) {
    countMap.set(row.package_id, (countMap.get(row.package_id) ?? 0) + 1);
  }

  const attemptByPkg = new Map<
    string,
    { id: string; status: string; score_total: number | null }
  >();
  for (const a of attempts ?? []) {
    if (!attemptByPkg.has(a.package_id)) {
      attemptByPkg.set(a.package_id, a);
    }
  }

  function canAccessPackage(accessTier: string): boolean {
    if (sub.tier === "premium" || sub.tier === "trial") return true;
    return accessTier === "free";
  }

  const diagnostics = (packages ?? []).filter((p) => p.type === "diagnostic");
  const tryouts = (packages ?? []).filter((p) => p.type === "tryout");

  return (
    <StudentShell profile={profile}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="font-pixel text-2xl sm:text-3xl font-bold text-[#102542]">
              Arena Asesmen UTBK-SNBT
            </h1>
            <p className="text-sm text-[#102542]/80">
              Kerjakan Tes Diagnostik untuk memetakan kemampuan awal, lalu asah
              skor lewat paket Tryout.
            </p>
          </div>
          {sub.tier === "free" && (
            <Link href="/upgrade">
              <PixelButton variant="gold" size="sm">
                <Crown className="h-4 w-4" /> Buka Semua Paket
              </PixelButton>
            </Link>
          )}
        </div>

        {/* Diagnostic Section */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <PixelBadge variant="cyan">TAHAP 1</PixelBadge>
            <h2 className="font-pixel text-xl font-bold">Tes Diagnostik</h2>
          </div>

          {diagnostics.length === 0 ? (
            <PixelCard variant="white">
              <p className="text-sm text-[#102542]/75">
                Belum ada paket Tes Diagnostik yang dipublikasikan oleh Admin.
              </p>
            </PixelCard>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {diagnostics.map((pkg) => {
                const totalQ = countMap.get(pkg.id) ?? 0;
                const latestAttempt = attemptByPkg.get(pkg.id);
                const allowed = canAccessPackage(pkg.access_tier);
                return (
                  <PixelCard key={pkg.id} variant="cyan" thickBorder className="flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <PixelBadge variant="navy">DIAGNOSTIK</PixelBadge>
                        <PixelBadge
                          variant={pkg.access_tier === "free" ? "green" : "gold"}
                        >
                          {pkg.access_tier.toUpperCase()}
                        </PixelBadge>
                      </div>
                      <h3 className="font-pixel text-xl font-bold">
                        {pkg.title}
                      </h3>
                      <p className="text-sm text-[#102542]/85">
                        {pkg.description || "Pemetaan kemampuan 7 subtes SNBT."}
                      </p>
                      <p className="font-pixel text-xs font-bold text-[#102542]/75">
                        {totalQ} Soal Terverifikasi
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!allowed ? (
                        <Link href="/upgrade" className="w-full">
                          <PixelButton variant="gold" size="sm" fullWidth>
                            <Lock className="h-4 w-4" /> Upgrade untuk Akses
                          </PixelButton>
                        </Link>
                      ) : latestAttempt?.status === "submitted" ? (
                        <>
                          <Link
                            href={`/tryout/result/${latestAttempt.id}`}
                            className="flex-1"
                          >
                            <PixelButton variant="green" size="sm" fullWidth>
                              <CheckCircle2 className="h-4 w-4" /> Hasil (
                              {Math.round(Number(latestAttempt.score_total ?? 0))})
                            </PixelButton>
                          </Link>
                          {sub.isActivePaidOrTrial && (
                            <Link href={`/tryout/${pkg.id}?new=1`}>
                              <PixelButton variant="white" size="sm">
                                Ulangi
                              </PixelButton>
                            </Link>
                          )}
                        </>
                      ) : (
                        <Link href={`/tryout/${pkg.id}`} className="w-full">
                          <PixelButton
                            variant="gold"
                            size="md"
                            fullWidth
                            disabled={totalQ === 0}
                          >
                            <Play className="h-4 w-4 fill-[#102542]" />
                            {latestAttempt?.status === "in_progress"
                              ? "Lanjutkan Diagnostik"
                              : totalQ === 0
                                ? "Soal Sedang Disiapkan"
                                : "Mulai Tes Diagnostik"}
                          </PixelButton>
                        </Link>
                      )}
                    </div>
                  </PixelCard>
                );
              })}
            </div>
          )}
        </section>

        {/* Tryout Section */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <PixelBadge variant="gold">TAHAP 2</PixelBadge>
            <h2 className="font-pixel text-xl font-bold">
              Tryout UTBK-SNBT
            </h2>
          </div>

          {tryouts.length === 0 ? (
            <PixelCard variant="white">
              <p className="text-sm text-[#102542]/75">
                Belum ada paket Tryout UTBK-SNBT yang dipublikasikan.
              </p>
            </PixelCard>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {tryouts.map((pkg) => {
                const totalQ = countMap.get(pkg.id) ?? 0;
                const latestAttempt = attemptByPkg.get(pkg.id);
                const allowed = canAccessPackage(pkg.access_tier);

                return (
                  <PixelCard key={pkg.id} variant="white" thickBorder className="flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-pixel inline-flex items-center gap-1 text-xs font-bold text-[#102542]/75">
                          <FileSpreadsheet className="h-4 w-4" /> TRYOUT SNBT
                        </span>
                        <PixelBadge
                          variant={
                            pkg.access_tier === "free"
                              ? "green"
                              : pkg.access_tier === "trial"
                                ? "cyan"
                                : "gold"
                          }
                        >
                          {pkg.access_tier === "trial" && (
                            <Sparkles className="h-3 w-3" />
                          )}
                          {pkg.access_tier.toUpperCase()}
                        </PixelBadge>
                      </div>
                      <h3 className="font-pixel text-xl font-bold">
                        {pkg.title}
                      </h3>
                      <p className="text-sm text-[#102542]/80">
                        {pkg.description || "Simulasi Tryout UTBK-SNBT."}
                      </p>
                      <p className="font-pixel text-xs font-bold text-[#102542]/75">
                        {totalQ} Soal Terverifikasi
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!allowed ? (
                        <Link href="/upgrade" className="w-full">
                          <PixelButton variant="gold" size="sm" fullWidth>
                            <Lock className="h-4 w-4" /> Khusus Trial / Premium
                          </PixelButton>
                        </Link>
                      ) : latestAttempt?.status === "submitted" ? (
                        <>
                          <Link
                            href={`/tryout/result/${latestAttempt.id}`}
                            className="flex-1"
                          >
                            <PixelButton variant="green" size="sm" fullWidth>
                              <CheckCircle2 className="h-4 w-4" /> Lihat Hasil (
                              {Math.round(Number(latestAttempt.score_total ?? 0))})
                            </PixelButton>
                          </Link>
                          <Link href={`/tryout/${pkg.id}?new=1`}>
                            <PixelButton variant="white" size="sm">
                              Kerjakan Lagi
                            </PixelButton>
                          </Link>
                        </>
                      ) : (
                        <Link href={`/tryout/${pkg.id}`} className="w-full">
                          <PixelButton
                            variant="cyan"
                            size="md"
                            fullWidth
                            disabled={totalQ === 0}
                          >
                            <Play className="h-4 w-4 fill-[#102542]" />
                            {latestAttempt?.status === "in_progress"
                              ? "Lanjutkan Tryout"
                              : totalQ === 0
                                ? "Soal Sedang Disiapkan"
                                : "Kerjakan Tryout"}
                          </PixelButton>
                        </Link>
                      )}
                    </div>
                  </PixelCard>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </StudentShell>
  );
}
