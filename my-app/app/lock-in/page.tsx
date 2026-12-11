import { requireStudentProfile, getGlobalSettings } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { StudentShell } from "@/components/layout/StudentShell";
import { LockInTimerClient } from "@/components/lock-in/LockInTimerClient";

export const metadata = {
  title: "Lock-in Focus Timer",
};

async function getLockInStats(userId: string) {
  const supabase = await createClient();
  const nowMs = Date.now();
  const sevenDaysAgo = new Date(nowMs - 6 * 24 * 60 * 60 * 1000);

  const { data: sessions } = await supabase
    .from("lock_in_sessions")
    .select("subject, duration_seconds, created_at, status")
    .eq("user_id", userId)
    .eq("status", "completed")
    .order("created_at", { ascending: false });

  const jakartaFmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  });
  const dayLabelFmt = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "short",
  });

  const todayKey = jakartaFmt.format(new Date(nowMs));
  const dayBuckets = new Map<string, { label: string; seconds: number }>();

  for (let i = 6; i >= 0; i--) {
    const d = new Date(nowMs - i * 24 * 60 * 60 * 1000);
    const key = jakartaFmt.format(d);
    dayBuckets.set(key, {
      label: dayLabelFmt.format(d).slice(0, 3),
      seconds: 0,
    });
  }

  let todaySeconds = 0;
  const subjectTotals = new Map<string, number>();

  for (const row of sessions ?? []) {
    const sec = row.duration_seconds || 0;
    const key = jakartaFmt.format(new Date(row.created_at));
    if (key === todayKey) {
      todaySeconds += sec;
    }
    if (new Date(row.created_at) >= sevenDaysAgo && dayBuckets.has(key)) {
      const bucket = dayBuckets.get(key)!;
      bucket.seconds += sec;
    }
    subjectTotals.set(row.subject, (subjectTotals.get(row.subject) ?? 0) + sec);
  }

  return {
    todayMinutes: Math.floor(todaySeconds / 60),
    last7Days: Array.from(dayBuckets.values()).map((b) => ({
      label: b.label,
      minutes: Math.round(b.seconds / 60),
    })),
    subjectBreakdown: Array.from(subjectTotals.entries())
      .map(([subject, seconds]) => ({
        subject,
        minutes: Math.round(seconds / 60),
      }))
      .sort((a, b) => b.minutes - a.minutes),
  };
}

export default async function LockInPage() {
  const profile = await requireStudentProfile();
  const settings = await getGlobalSettings();
  const { todayMinutes, last7Days, subjectBreakdown } = await getLockInStats(
    profile.id
  );

  return (
    <StudentShell profile={profile}>
      <div className="space-y-4">
        <div>
          <h1 className="font-pixel text-2xl sm:text-3xl font-bold text-[#102542]">
            Lock-in Focus Timer
          </h1>
          <p className="text-sm text-[#102542]/80">
            Fokus tanpa gangguan, kumpulkan XP, dan jaga streak harianmu!
          </p>
        </div>

        <LockInTimerClient
          tabToleranceSeconds={settings.tab_switch_tolerance_seconds}
          afkIntervalMinutes={settings.afk_check_interval_minutes}
          dailyStreakMinMinutes={settings.daily_streak_min_minutes}
          todayMinutes={todayMinutes}
          last7Days={last7Days}
          subjectBreakdown={subjectBreakdown}
        />
      </div>
    </StudentShell>
  );
}
