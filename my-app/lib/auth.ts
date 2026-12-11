import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { GlobalSettings, Profile } from "@/lib/types";

export const DEFAULT_GLOBAL_SETTINGS: GlobalSettings = {
  utbk_target_date: "2027-05-03T08:00:00+07:00",
  tab_switch_tolerance_seconds: 30,
  daily_streak_min_minutes: 25,
  afk_check_interval_minutes: 25,
  discord_invite_url: "https://discord.gg/beraniptn",
  whatsapp_group_url: "https://chat.whatsapp.com/beraniptn",
  admin_whatsapp_number: "6281234567890",
  payment_info: {
    qris_label: "BERANI PTN OFFICIAL",
    bank_name: "BCA",
    account_number: "1234567890",
    account_holder: "Berani Belajar Indonesia",
  },
  lockin_schedule: [
    {
      day: "Senin & Rabu",
      time: "19:30 - 21:00 WIB",
      title: "Lock-in Bareng TPS & Penalaran",
    },
    {
      day: "Sabtu",
      time: "09:00 - 11:30 WIB",
      title: "Simulasi Tryout & Bedah Soal",
    },
  ],
};

export async function getOptionalUserAndProfile(): Promise<{
  configured: boolean;
  userId: string | null;
  profile: Profile | null;
}> {
  await connection();
  if (!isSupabaseConfigured()) {
    return { configured: false, userId: null, profile: null };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { configured: true, userId: null, profile: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return {
    configured: true,
    userId: user.id,
    profile: (profile as Profile) ?? null,
  };
}

export async function requireStudentProfile(): Promise<Profile> {
  await connection();
  if (!isSupabaseConfigured()) {
    redirect("/?setup=required");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/?auth=required");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) {
    redirect("/onboarding");
  }

  if (!profile.onboarding_completed) {
    redirect("/onboarding");
  }

  return profile as Profile;
}

export async function requireAdminProfile(): Promise<Profile> {
  await connection();
  if (!isSupabaseConfigured()) {
    redirect("/?setup=required");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/?auth=required");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "admin") {
    redirect("/dashboard");
  }

  return profile as Profile;
}

export async function getGlobalSettings(): Promise<GlobalSettings> {
  if (!isSupabaseConfigured()) {
    return DEFAULT_GLOBAL_SETTINGS;
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("app_settings")
      .select("key, value");

    if (error || !data) {
      return DEFAULT_GLOBAL_SETTINGS;
    }

    const map = new Map<string, unknown>();
    for (const row of data) {
      map.set(row.key, row.value);
    }

    return {
      utbk_target_date:
        typeof map.get("utbk_target_date") === "string"
          ? (map.get("utbk_target_date") as string)
          : DEFAULT_GLOBAL_SETTINGS.utbk_target_date,
      tab_switch_tolerance_seconds:
        typeof map.get("tab_switch_tolerance_seconds") === "number"
          ? (map.get("tab_switch_tolerance_seconds") as number)
          : DEFAULT_GLOBAL_SETTINGS.tab_switch_tolerance_seconds,
      daily_streak_min_minutes:
        typeof map.get("daily_streak_min_minutes") === "number"
          ? (map.get("daily_streak_min_minutes") as number)
          : DEFAULT_GLOBAL_SETTINGS.daily_streak_min_minutes,
      afk_check_interval_minutes:
        typeof map.get("afk_check_interval_minutes") === "number"
          ? (map.get("afk_check_interval_minutes") as number)
          : DEFAULT_GLOBAL_SETTINGS.afk_check_interval_minutes,
      discord_invite_url:
        typeof map.get("discord_invite_url") === "string"
          ? (map.get("discord_invite_url") as string)
          : DEFAULT_GLOBAL_SETTINGS.discord_invite_url,
      whatsapp_group_url:
        typeof map.get("whatsapp_group_url") === "string"
          ? (map.get("whatsapp_group_url") as string)
          : DEFAULT_GLOBAL_SETTINGS.whatsapp_group_url,
      admin_whatsapp_number:
        typeof map.get("admin_whatsapp_number") === "string"
          ? (map.get("admin_whatsapp_number") as string)
          : DEFAULT_GLOBAL_SETTINGS.admin_whatsapp_number,
      payment_info:
        (map.get("payment_info") as GlobalSettings["payment_info"]) ??
        DEFAULT_GLOBAL_SETTINGS.payment_info,
      lockin_schedule: Array.isArray(map.get("lockin_schedule"))
        ? (map.get("lockin_schedule") as GlobalSettings["lockin_schedule"])
        : DEFAULT_GLOBAL_SETTINGS.lockin_schedule,
    };
  } catch {
    return DEFAULT_GLOBAL_SETTINGS;
  }
}
