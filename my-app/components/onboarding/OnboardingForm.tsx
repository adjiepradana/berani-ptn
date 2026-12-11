"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sparkles, ShieldCheck } from "lucide-react";
import { EDUCATION_STATUS_OPTIONS } from "@/lib/constants";
import type { EducationStatus, Profile } from "@/lib/types";
import { completeOnboardingAction } from "@/app/onboarding/actions";
import { PixelCard } from "@/components/pixel/PixelCard";
import { PixelButton } from "@/components/pixel/PixelButton";
import { PixelBadge } from "@/components/pixel/PixelBadge";
import { PixelInput, PixelSelect } from "@/components/pixel/PixelInput";

export function OnboardingForm({ profile }: { profile: Profile | null }) {
  const router = useRouter();

  const [nickname, setNickname] = useState(
    profile?.nickname || profile?.full_name?.split(" ")[0] || ""
  );
  const [educationStatus, setEducationStatus] = useState<EducationStatus>(
    profile?.education_status || "Kelas 12"
  );
  const [schoolName, setSchoolName] = useState(profile?.school_name || "");
  const [city, setCity] = useState(profile?.city || "");
  const [targetPtn1, setTargetPtn1] = useState(profile?.target_ptn_1 || "");
  const [targetProdi1, setTargetProdi1] = useState(
    profile?.target_prodi_1 || ""
  );
  const [targetPtn2, setTargetPtn2] = useState(profile?.target_ptn_2 || "");
  const [targetProdi2, setTargetProdi2] = useState(
    profile?.target_prodi_2 || ""
  );
  const [dailyTargetMinutes, setDailyTargetMinutes] = useState(
    String(profile?.daily_target_minutes || 60)
  );
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    const res = await completeOnboardingAction({
      nickname,
      education_status: educationStatus,
      school_name: schoolName,
      city,
      target_ptn_1: targetPtn1,
      target_prodi_1: targetProdi1,
      target_ptn_2: targetPtn2,
      target_prodi_2: targetProdi2,
      daily_target_minutes: Number(dailyTargetMinutes) || 60,
      parental_consent_accepted: consentAccepted,
    });

    if (!res.ok) {
      setErrorMsg(res.error ?? "Gagal menyimpan profil.");
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <PixelBadge variant="gold">
            <Sparkles className="h-3.5 w-3.5" />
            BONUS TRIAL 7 HARI OTOMATIS
          </PixelBadge>
          <h1 className="font-pixel mt-2 text-2xl sm:text-3xl font-bold text-[#102542]">
            Buat Karakter Pejuang PTN-mu!
          </h1>
          <p className="text-sm text-[#102542]/80">
            Lengkapi data singkat di bawah ini untuk memulai petualangan dan
            mengaktifkan akses penuh 7 hari gratis.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="border-2 border-[#102542] bg-[#FF5E7E] p-3 text-sm font-bold text-white shadow-[2px_2px_0px_#102542]">
          {errorMsg}
        </div>
      )}

      <PixelCard variant="white" thickBorder className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="font-pixel mb-1 block text-sm font-bold">
              Nama Panggilan *
            </label>
            <PixelInput
              required
              placeholder="Contoh: Daffa"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
            />
          </div>

          <div>
            <label className="font-pixel mb-1 block text-sm font-bold">
              Status Pendidikan *
            </label>
            <PixelSelect
              value={educationStatus}
              onChange={(e) =>
                setEducationStatus(e.target.value as EducationStatus)
              }
            >
              {EDUCATION_STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </PixelSelect>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="font-pixel mb-1 block text-sm font-bold">
              Asal Sekolah (Opsional)
            </label>
            <PixelInput
              placeholder="Contoh: SMAN 1 Bandung"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
            />
          </div>

          <div>
            <label className="font-pixel mb-1 block text-sm font-bold">
              Kota / Kabupaten *
            </label>
            <PixelInput
              required
              placeholder="Contoh: Bandung"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </div>
        </div>

        <div className="border-t-2 border-dashed border-[#102542]/25 pt-4 space-y-3">
          <h2 className="font-pixel text-lg font-bold text-[#102542]">
            Target PTN & Prodi Impian
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="font-pixel mb-1 block text-sm font-bold">
                PTN Pilihan 1 *
              </label>
              <PixelInput
                required
                placeholder="Contoh: ITB"
                value={targetPtn1}
                onChange={(e) => setTargetPtn1(e.target.value)}
              />
            </div>
            <div>
              <label className="font-pixel mb-1 block text-sm font-bold">
                Prodi Pilihan 1 *
              </label>
              <PixelInput
                required
                placeholder="Contoh: STEI - Komputasi"
                value={targetProdi1}
                onChange={(e) => setTargetProdi1(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="font-pixel mb-1 block text-sm font-bold">
                PTN Pilihan 2 (Opsional)
              </label>
              <PixelInput
                placeholder="Contoh: UI"
                value={targetPtn2}
                onChange={(e) => setTargetPtn2(e.target.value)}
              />
            </div>
            <div>
              <label className="font-pixel mb-1 block text-sm font-bold">
                Prodi Pilihan 2 (Opsional)
              </label>
              <PixelInput
                placeholder="Contoh: Ilmu Komputer"
                value={targetProdi2}
                onChange={(e) => setTargetProdi2(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="border-t-2 border-dashed border-[#102542]/25 pt-4">
          <label className="font-pixel mb-1 block text-sm font-bold">
            Target Belajar Harian (Menit) *
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {[30, 60, 90, 120, 180].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setDailyTargetMinutes(String(preset))}
                className={`font-pixel border-2 border-[#102542] px-3 py-1.5 text-sm font-bold cursor-pointer ${
                  Number(dailyTargetMinutes) === preset
                    ? "bg-[#00E5FF] shadow-[2px_2px_0px_#102542]"
                    : "bg-white hover:bg-[#E6F7FD]"
                }`}
              >
                {preset} mnt
              </button>
            ))}
            <PixelInput
              type="number"
              min={15}
              max={720}
              className="w-28"
              value={dailyTargetMinutes}
              onChange={(e) => setDailyTargetMinutes(e.target.value)}
            />
          </div>
        </div>

        {/* UU PDP Mandatory Consent */}
        <div className="border-2 border-[#102542] bg-[#DCFCF2] p-3.5 shadow-[2px_2px_0px_#102542]">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              required
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-[#102542]"
            />
            <span className="text-xs sm:text-sm leading-relaxed text-[#102542]">
              <strong className="font-pixel text-sm block mb-0.5 flex items-center gap-1">
                <ShieldCheck className="inline h-4 w-4 text-[#102542]" />
                Persetujuan Orang Tua/Wali & Kebijakan Privasi (UU PDP) *
              </strong>
              Saya menyetujui{" "}
              <Link href="/privacy" target="_blank" className="underline font-bold">
                Kebijakan Privasi Berani PTN
              </Link>{" "}
              serta menyatakan bahwa saya telah memperoleh persetujuan dari
              orang tua/wali apabila berusia di bawah 18 tahun.
            </span>
          </label>
        </div>

        <PixelButton
          type="submit"
          variant="gold"
          size="lg"
          fullWidth
          disabled={loading}
        >
          {loading
            ? "Mengaktifkan Trial 7 Hari..."
            : "Simpan Profil & Aktifkan Trial 7 Hari"}
        </PixelButton>
      </PixelCard>
    </form>
  );
}
