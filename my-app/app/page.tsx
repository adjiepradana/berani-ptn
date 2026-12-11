import Link from "next/link";
import {
  Sparkles,
  Target,
  Timer,
  Users,
  Check,
  X,
  ShieldCheck,
  ArrowRight,
  Flame,
} from "lucide-react";
import { getOptionalUserAndProfile } from "@/lib/auth";
import { PixelCard } from "@/components/pixel/PixelCard";
import { PixelBadge } from "@/components/pixel/PixelBadge";
import { PixelButton } from "@/components/pixel/PixelButton";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { DemoLoginPanel } from "@/components/auth/DemoLoginPanel";

export default async function LandingPage({
  searchParams,
}: {
  searchParams: Promise<{ auth?: string; setup?: string }>;
}) {
  const params = await searchParams;
  const { configured, userId, profile } = await getOptionalUserAndProfile();

  return (
    <div className="min-h-screen flex flex-col bg-pixel-sky bg-pixel-grid">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b-4 border-[#102542] bg-[#5BC0EB]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/berani-logo.jpg"
              alt="Logo Berani PTN"
              className="h-10 w-10 border-2 border-[#102542] object-cover pixelated shadow-[2px_2px_0px_#102542]"
            />
            <div>
              <span className="font-pixel block text-xl font-bold leading-none text-[#102542]">
                BERANI PTN
              </span>
              <span className="font-pixel block text-xs font-bold text-[#102542]/80">
                8-BIT UTBK-SNBT QUEST
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/privacy"
              className="font-pixel hidden sm:inline-block border-2 border-[#102542] bg-white px-3 py-1.5 text-sm font-bold text-[#102542] shadow-[2px_2px_0px_#102542] hover:bg-[#E6F7FD]"
            >
              Privasi & UU PDP
            </Link>
            {userId ? (
              <Link href={profile?.onboarding_completed ? "/dashboard" : "/onboarding"}>
                <PixelButton variant="gold" size="sm">
                  Buka Aplikasi <ArrowRight className="h-4 w-4" />
                </PixelButton>
              </Link>
            ) : (
              <GoogleSignInButton
                label="Masuk Google"
                size="sm"
                variant="gold"
              />
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-12 space-y-12">
        {/* Alert Banners */}
        {!configured && (
          <PixelCard variant="gold" thickBorder>
            <p className="font-pixel text-base font-bold">
              ⚠️ Mode Preview (Supabase belum dihubungkan)
            </p>
            <p className="mt-1 text-sm">
              Salin <code>.env.example</code> menjadi <code>.env.local</code>,
              isi kredensial Supabase & jalankan <code>supabase/schema.sql</code>{" "}
              untuk mengaktifkan login Google dan database.
            </p>
          </PixelCard>
        )}

        {params.auth === "required" && (
          <PixelCard variant="gold">
            <p className="font-pixel text-base font-bold">
              Silakan masuk dengan akun Google terlebih dahulu untuk melanjutkan
              petualanganmu.
            </p>
          </PixelCard>
        )}

        {params.auth === "error" && (
          <PixelCard variant="white" className="bg-[#FFE3EA]">
            <p className="font-pixel text-base font-bold text-[#102542]">
              Terjadi kendala saat login Google. Pastikan konfigurasi OAuth
              callback sudah sesuai dan coba lagi.
            </p>
          </PixelCard>
        )}

        {/* Hero Section */}
        <section className="grid gap-6 md:grid-cols-12 md:items-center">
          <div className="md:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <PixelBadge variant="gold">
                <Sparkles className="h-3.5 w-3.5" />
                TRIAL PENUH 7 HARI GRATIS
              </PixelBadge>
              <PixelBadge variant="cyan">PWA MOBILE-FIRST</PixelBadge>
            </div>

            <h1 className="font-pixel text-4xl sm:text-5xl font-bold leading-tight text-[#102542]">
              Petualangan Menuju PTN Impian Dimulai di Sini!
            </h1>

            <p className="text-base sm:text-lg font-medium leading-relaxed text-[#102542]/90">
              Gabungkan <strong>Asesmen UTBK-SNBT</strong>, timer{" "}
              <strong>Lock-in Belajar Fokus</strong> dengan XP & streak, serta{" "}
              <strong>Komunitas Pejuang PTN</strong> supaya konsistensi
              belajarmu terbukti menaikkan skor tryout.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              {userId ? (
                <Link
                  href={
                    profile?.onboarding_completed ? "/dashboard" : "/onboarding"
                  }
                  className="w-full sm:w-auto"
                >
                  <PixelButton variant="gold" size="lg" fullWidth>
                    Lanjut ke Dashboard <ArrowRight className="h-5 w-5" />
                  </PixelButton>
                </Link>
              ) : (
                <GoogleSignInButton
                  label="Masuk dengan Google — Mulai Trial 7 Hari"
                  size="lg"
                  fullWidth
                />
              )}
              <a href="#paket" className="w-full sm:w-auto">
                <PixelButton variant="white" size="lg" fullWidth>
                  Lihat Paket
                </PixelButton>
              </a>
            </div>

            <p className="text-xs font-medium text-[#102542]/80 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#06D6A0]" />
              Kepatuhan UU PDP: Tersedia persetujuan orang tua/wali untuk
              pelajar di bawah 18 tahun.
            </p>

            {!userId && <DemoLoginPanel />}
          </div>

          <div className="md:col-span-5">
            <PixelCard variant="white" thickBorder padding="sm" className="bg-[#E6F7FD]">
              <div className="relative overflow-hidden border-2 border-[#102542]">
                <img
                  src="/images/berani-logo.jpg"
                  alt="Berani 2026 Pixel Art"
                  className="w-full aspect-square object-cover pixelated"
                />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="border-2 border-[#102542] bg-[#FFD166] p-2">
                  <p className="font-pixel text-lg font-bold">7 SUBTES</p>
                  <p className="text-[11px] font-bold">Format SNBT</p>
                </div>
                <div className="border-2 border-[#102542] bg-[#06D6A0] p-2">
                  <p className="font-pixel text-lg font-bold">LOCK-IN</p>
                  <p className="text-[11px] font-bold">Anti-AFK & Tab</p>
                </div>
                <div className="border-2 border-[#102542] bg-[#00E5FF] p-2">
                  <p className="font-pixel text-lg font-bold">XP + LVL</p>
                  <p className="text-[11px] font-bold">Streak Harian</p>
                </div>
              </div>
            </PixelCard>
          </div>
        </section>

        {/* 3 Pillars Section */}
        <section className="space-y-4">
          <div className="text-center space-y-1">
            <PixelBadge variant="navy">3 PILAR UTAMA</PixelBadge>
            <h2 className="font-pixel text-3xl font-bold text-[#102542]">
              Strategi Menang UTBK-SNBT
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <PixelCard variant="white" thickBorder>
              <div className="mb-3 inline-flex h-12 w-12 items-center justify-center border-2 border-[#102542] bg-[#00E5FF] shadow-[2px_2px_0px_#102542]">
                <Target className="h-6 w-6 text-[#102542]" />
              </div>
              <h3 className="font-pixel text-xl font-bold">1. Asesmen & Peta Kelemahan</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#102542]/85">
                Mulai dari Tes Diagnostik untuk memetakan kekuatan di 7 subtes
                (PU, PPU, PBM, PK, LBI, LBE, PM), lanjut tryout lengkap dengan
                notasi rumus KaTeX dan pembahasan terstruktur.
              </p>
            </PixelCard>

            <PixelCard variant="white" thickBorder>
              <div className="mb-3 inline-flex h-12 w-12 items-center justify-center border-2 border-[#102542] bg-[#FFD166] shadow-[2px_2px_0px_#102542]">
                <Timer className="h-6 w-6 text-[#102542]" />
              </div>
              <h3 className="font-pixel text-xl font-bold">2. Lock-in Timer Fokus</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#102542]/85">
                Timer akurat berbasis timestamp, deteksi pindah tab melebihi
                toleransi, dan cek anti-AFK setiap 25 menit. Kumpulkan XP, naik
                level, dan jaga <Flame className="inline h-4 w-4 text-[#FF5E7E]" />{" "}
                streak harianmu!
              </p>
            </PixelCard>

            <PixelCard variant="white" thickBorder>
              <div className="mb-3 inline-flex h-12 w-12 items-center justify-center border-2 border-[#102542] bg-[#06D6A0] shadow-[2px_2px_0px_#102542]">
                <Users className="h-6 w-6 text-[#102542]" />
              </div>
              <h3 className="font-pixel text-xl font-bold">3. Komunitas Akuntabilitas</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#102542]/85">
                Tidak perlu berjuang sendirian. Gabung sesi Lock-in Bareng
                terjadwal bersama pejuang PTN dari Kelas 10–12, Gap Year, hingga
                Semi-gap lewat Discord & Grup WA resmi.
              </p>
            </PixelCard>
          </div>
        </section>

        {/* Plan Comparison */}
        <section id="paket" className="space-y-4">
          <div className="text-center space-y-1">
            <PixelBadge variant="gold">PILIHAN PAKET</PixelBadge>
            <h2 className="font-pixel text-3xl font-bold text-[#102542]">
              Bandingkan Trial, Gratis & Premium
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {/* Trial 7 Hari */}
            <PixelCard variant="cyan" thickBorder className="flex flex-col">
              <div className="flex items-center justify-between">
                <h3 className="font-pixel text-2xl font-bold">Trial 7 Hari</h3>
                <PixelBadge variant="navy">OTOMATIS</PixelBadge>
              </div>
              <p className="font-pixel text-3xl font-bold mt-2">Rp 0</p>
              <p className="text-xs font-semibold text-[#102542]/75">
                Langsung aktif setelah menyelesaikan onboarding
              </p>
              <ul className="mt-4 space-y-2 text-sm flex-1">
                <li className="flex items-start gap-2">
                  <Check className="h-4 w-4 shrink-0 text-[#102542] mt-0.5" />
                  <span>Akses penuh seluruh fitur Premium selama 7 hari</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="h-4 w-4 shrink-0 text-[#102542] mt-0.5" />
                  <span>Lock-in Timer, XP, Level & Streak</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="h-4 w-4 shrink-0 text-[#102542] mt-0.5" />
                  <span>Tes Diagnostik & Tryout + Pembahasan penuh</span>
                </li>
              </ul>
            </PixelCard>

            {/* Gratis */}
            <PixelCard variant="white" thickBorder className="flex flex-col">
              <div className="flex items-center justify-between">
                <h3 className="font-pixel text-2xl font-bold">Paket Gratis</h3>
                <PixelBadge variant="white">DASAR</PixelBadge>
              </div>
              <p className="font-pixel text-3xl font-bold mt-2">Rp 0</p>
              <p className="text-xs font-semibold text-[#102542]/75">
                Berlaku otomatis setelah masa Trial berakhir
              </p>
              <ul className="mt-4 space-y-2 text-sm flex-1">
                <li className="flex items-start gap-2">
                  <Check className="h-4 w-4 shrink-0 text-[#06D6A0] mt-0.5" />
                  <span>Lock-in Timer, Streak & statistik dasar</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="h-4 w-4 shrink-0 text-[#06D6A0] mt-0.5" />
                  <span>Tes Diagnostik 1 kali + 1 paket Tryout gratis</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="h-4 w-4 shrink-0 text-[#06D6A0] mt-0.5" />
                  <span>Komunitas Discord & WA publik</span>
                </li>
                <li className="flex items-start gap-2 text-[#102542]/60">
                  <X className="h-4 w-4 shrink-0 text-[#FF5E7E] mt-0.5" />
                  <span>Pembahasan soal dibatasi 3 soal pertama</span>
                </li>
              </ul>
            </PixelCard>

            {/* Premium */}
            <PixelCard variant="gold" thickBorder className="flex flex-col">
              <div className="flex items-center justify-between">
                <h3 className="font-pixel text-2xl font-bold">Premium</h3>
                <PixelBadge variant="green">TERBAIK</PixelBadge>
              </div>
              <p className="font-pixel text-3xl font-bold mt-2">
                Mulai Rp 49rb
              </p>
              <p className="text-xs font-semibold text-[#102542]/75">
                Paket Bulanan atau Paket Musiman sampai SNBT
              </p>
              <ul className="mt-4 space-y-2 text-sm flex-1">
                <li className="flex items-start gap-2">
                  <Check className="h-4 w-4 shrink-0 text-[#102542] mt-0.5" />
                  <span>Semua paket Tryout UTBK-SNBT & Diagnostik unlimited</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="h-4 w-4 shrink-0 text-[#102542] mt-0.5" />
                  <span>Pembahasan teks & rumus KaTeX terbuka 100%</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="h-4 w-4 shrink-0 text-[#102542] mt-0.5" />
                  <span>Peta kekuatan & kelemahan mendalam per subtes</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="h-4 w-4 shrink-0 text-[#102542] mt-0.5" />
                  <span>Aktivasi mudah via QRIS / Transfer + WA Admin</span>
                </li>
              </ul>
            </PixelCard>
          </div>
        </section>
      </main>

      {/* Grass Footer */}
      <footer className="border-t-4 border-[#102542] bg-[#06D6A0] py-6">
        <div className="mx-auto flex max-w-5xl flex-col sm:flex-row items-center justify-between gap-3 px-4 text-sm font-bold text-[#102542]">
          <p className="font-pixel text-base">
            © 2026 BERANI PTN — Petualangan Menuju Kampus Impian
          </p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="underline hover:text-white">
              Kebijakan Privasi & UU PDP
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
