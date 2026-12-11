import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { PixelCard } from "@/components/pixel/PixelCard";
import { PixelButton } from "@/components/pixel/PixelButton";

export const metadata = {
  title: "Kebijakan Privasi & Kepatuhan UU PDP",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-pixel-sky bg-pixel-grid px-4 py-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/">
            <PixelButton variant="white" size="sm">
              <ArrowLeft className="h-4 w-4" /> Kembali
            </PixelButton>
          </Link>
        </div>

        <PixelCard variant="white" thickBorder padding="lg" className="space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center border-2 border-[#102542] bg-[#06D6A0]">
              <ShieldCheck className="h-6 w-6 text-[#102542]" />
            </div>
            <div>
              <h1 className="font-pixel text-2xl sm:text-3xl font-bold">
                Kebijakan Privasi & Perlindungan Data Anak (UU PDP)
              </h1>
              <p className="text-xs font-semibold text-[#102542]/70">
                Terakhir diperbarui: Desember 2026
              </p>
            </div>
          </div>

          <div className="space-y-4 text-sm leading-relaxed text-[#102542]/90">
            <section>
              <h2 className="font-pixel text-lg font-bold text-[#102542]">
                1. Data yang Kami Kumpulkan (Minimalisasi Data)
              </h2>
              <p className="mt-1">
                Berani PTN hanya mengumpulkan data yang diperlukan untuk
                pengalaman belajar UTBK-SNBT: alamat email & nama dari Google
                OAuth, nama panggilan, status jenjang pendidikan, kota, asal
                sekolah (opsional), target PTN & prodi, target menit belajar
                harian, riwayat sesi Lock-in, dan jawaban tryout.
              </p>
            </section>

            <section>
              <h2 className="font-pixel text-lg font-bold text-[#102542]">
                2. Persetujuan Orang Tua/Wali (&lt; 18 Tahun)
              </h2>
              <p className="mt-1">
                Sesuai Undang-Undang Perlindungan Data Pribadi (UU No. 27 Tahun
                2022 / UU PDP), pengguna yang berusia di bawah 18 tahun wajib
                memperoleh izin dari orang tua atau wali sebelum mengaktifkan
                akun dan menggunakan platform. Persetujuan ini dicatat secara
                eksplisit beserta waktu pencatatannya saat onboarding.
              </p>
            </section>

            <section>
              <h2 className="font-pixel text-lg font-bold text-[#102542]">
                3. Transparansi Fitur Lock-in Web & PWA
              </h2>
              <p className="mt-1">
                Berani PTN adalah aplikasi web progresif (PWA) dan{" "}
                <strong>tidak dapat memblokir notifikasi atau aplikasi lain</strong>{" "}
                di perangkat ponsel secara paksa. Fitur deteksi pindah tab hanya
                mengamati status visibilitas tab browser selama sesi Lock-in
                berlangsung.
              </p>
            </section>

            <section>
              <h2 className="font-pixel text-lg font-bold text-[#102542]">
                4. Penghapusan & Akses Data
              </h2>
              <p className="mt-1">
                Siswa maupun orang tua/wali berhak meminta salinan atau
                penghapusan permanen data akun dengan menghubungi tim admin
                melalui WhatsApp resmi pada halaman Upgrade atau email support
                Berani PTN.
              </p>
            </section>
          </div>
        </PixelCard>
      </div>
    </div>
  );
}
