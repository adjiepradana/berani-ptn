"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function startLockInSessionAction(subject: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi login tidak ditemukan." };
  }

  const { data, error } = await supabase
    .from("lock_in_sessions")
    .insert({
      user_id: user.id,
      subject: subject || "Umum",
      status: "active",
      started_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Gagal memulai sesi." };
  }

  return { ok: true, sessionId: data.id };
}

export async function finishLockInSessionAction(input: {
  sessionId: string | null;
  subject: string;
  durationSeconds: number;
  status: "completed" | "aborted_tab_switch" | "aborted_afk" | "cancelled";
  afkChecksPassed: number;
  tabSwitches: number;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi login tidak ditemukan." };
  }

  const { data, error } = await supabase.rpc("finish_lock_in_session", {
    p_session_id: input.sessionId,
    p_subject: input.subject || "Umum",
    p_duration_seconds: Math.max(
      0,
      Math.min(43200, Math.round(input.durationSeconds))
    ),
    p_status: input.status,
    p_afk_checks_passed: input.afkChecksPassed,
    p_tab_switches: input.tabSwitches,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  const res = (data ?? {}) as {
    xpEarned?: number;
    newXp?: number;
    newLevel?: number;
    newStreak?: number;
    streakUpdated?: boolean;
  };

  revalidatePath("/dashboard");
  revalidatePath("/lock-in");

  return {
    ok: true,
    xpEarned: res.xpEarned ?? 0,
    newXp: res.newXp ?? 0,
    newLevel: res.newLevel ?? 1,
    newStreak: res.newStreak ?? 0,
    streakUpdated: Boolean(res.streakUpdated),
  };
}
