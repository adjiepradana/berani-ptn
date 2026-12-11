"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { EducationStatus } from "@/lib/types";

export interface OnboardingPayload {
  nickname: string;
  education_status: EducationStatus;
  school_name: string;
  city: string;
  target_ptn_1: string;
  target_prodi_1: string;
  target_ptn_2: string;
  target_prodi_2: string;
  daily_target_minutes: number;
  parental_consent_accepted: boolean;
}

export async function completeOnboardingAction(payload: OnboardingPayload) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi login tidak ditemukan." };
  }

  if (!payload.nickname.trim()) {
    return { ok: false, error: "Nama panggilan wajib diisi." };
  }

  if (!payload.city.trim()) {
    return { ok: false, error: "Kota domisili wajib diisi." };
  }

  if (!payload.target_ptn_1.trim() || !payload.target_prodi_1.trim()) {
    return {
      ok: false,
      error: "Target PTN & Prodi Pilihan 1 wajib diisi.",
    };
  }

  if (!payload.parental_consent_accepted) {
    return {
      ok: false,
      error:
        "Persetujuan Orang Tua/Wali dan Kebijakan Privasi wajib dicentang (UU PDP).",
    };
  }

  const dailyMinutes = Math.min(
    720,
    Math.max(15, Math.round(Number(payload.daily_target_minutes) || 60))
  );

  const { error } = await supabase.rpc("complete_onboarding", {
    p_nickname: payload.nickname.trim(),
    p_education_status: payload.education_status,
    p_school_name: payload.school_name.trim(),
    p_city: payload.city.trim(),
    p_target_ptn_1: payload.target_ptn_1.trim(),
    p_target_prodi_1: payload.target_prodi_1.trim(),
    p_target_ptn_2: payload.target_ptn_2.trim(),
    p_target_prodi_2: payload.target_prodi_2.trim(),
    p_daily_target_minutes: dailyMinutes,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/dashboard");
  revalidatePath("/onboarding");
  return { ok: true };
}
