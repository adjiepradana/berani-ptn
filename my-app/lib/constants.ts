import type { EducationStatus, Profile, SubtestCode, SubscriptionStatus } from "./types";

export const SUBTESTS: {
  code: SubtestCode;
  name: string;
  shortName: string;
  group: "TPS" | "Literasi";
  defaultMinutes: number;
  color: string;
}[] = [
  {
    code: "PU",
    name: "Penalaran Umum",
    shortName: "Penalaran Umum",
    group: "TPS",
    defaultMinutes: 30,
    color: "#00E5FF",
  },
  {
    code: "PPU",
    name: "Pengetahuan & Pemahaman Umum",
    shortName: "PPU",
    group: "TPS",
    defaultMinutes: 15,
    color: "#FFD166",
  },
  {
    code: "PBM",
    name: "Pemahaman Bacaan & Menulis",
    shortName: "PBM",
    group: "TPS",
    defaultMinutes: 25,
    color: "#06D6A0",
  },
  {
    code: "PK",
    name: "Pengetahuan Kuantitatif",
    shortName: "Kuantitatif",
    group: "TPS",
    defaultMinutes: 20,
    color: "#FF5E7E",
  },
  {
    code: "LBI",
    name: "Literasi Bahasa Indonesia",
    shortName: "Lit. Indonesia",
    group: "Literasi",
    defaultMinutes: 42,
    color: "#5BC0EB",
  },
  {
    code: "LBE",
    name: "Literasi Bahasa Inggris",
    shortName: "Lit. Inggris",
    group: "Literasi",
    defaultMinutes: 20,
    color: "#9B5DE5",
  },
  {
    code: "PM",
    name: "Penalaran Matematika",
    shortName: "Pen. Matematika",
    group: "Literasi",
    defaultMinutes: 43,
    color: "#F15BB5",
  },
];

export const SUBTEST_MAP: Record<SubtestCode, (typeof SUBTESTS)[number]> =
  SUBTESTS.reduce(
    (acc, item) => {
      acc[item.code] = item;
      return acc;
    },
    {} as Record<SubtestCode, (typeof SUBTESTS)[number]>
  );

export const EDUCATION_STATUS_OPTIONS: EducationStatus[] = [
  "Kelas 10",
  "Kelas 11",
  "Kelas 12",
  "Gap Year",
  "Semi-gap",
];

export const LOCKIN_SUBJECT_OPTIONS = [
  ...SUBTESTS.map((s) => ({ code: s.code, label: `${s.code} — ${s.shortName}` })),
  { code: "Umum", label: "Umum — Review / Catatan SNBT" },
];

export const UPGRADE_PLANS = [
  {
    id: "bulanan",
    name: "Paket Bulanan",
    priceIdr: 49000,
    priceLabel: "Rp 49.000",
    durationLabel: "30 Hari",
    durationDays: 30,
    badge: "Fleksibel",
    highlight: false,
    features: [
      "Akses penuh seluruh Tryout UTBK-SNBT",
      "Pembahasan lengkap semua soal + rumus KaTeX",
      "Peta kekuatan & kelemahan mendalam per topik",
      "Tes Diagnostik tanpa batas",
      "Lock-in timer, XP & streak harian",
    ],
  },
  {
    id: "musiman",
    name: "Paket Musiman (Sampai SNBT)",
    priceIdr: 129000,
    priceLabel: "Rp 129.000",
    durationLabel: "90+ Hari / Sampai SNBT",
    durationDays: 120,
    badge: "Paling Hemat",
    highlight: true,
    features: [
      "Semua fitur Paket Bulanan aktif hingga hari SNBT",
      "Hemat lebih dari 30% dibanding bulanan",
      "Prioritas akses paket tryout terbaru tiap rilis",
      "Badge Pejuang Musiman di profil & komunitas",
      "Cocok diteruskan ke orang tua via ringkasan WA",
    ],
  },
];

export function computeLevelFromXp(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  // 250 XP per level for clear RPG feedback
  const xpPerLevel = 250;
  const level = Math.floor(Math.max(0, xp) / xpPerLevel) + 1;
  const currentLevelXp = Math.max(0, xp) % xpPerLevel;
  const progressPercent = Math.min(100, Math.round((currentLevelXp / xpPerLevel) * 100));
  return {
    level,
    currentLevelXp,
    nextLevelXp: xpPerLevel,
    progressPercent,
  };
}

export function getEffectiveSubscription(profile: Pick<
  Profile,
  "subscription_status" | "trial_ends_at" | "subscription_expires_at"
>): {
  tier: SubscriptionStatus;
  daysLeft: number | null;
  isActivePaidOrTrial: boolean;
} {
  const now = Date.now();

  if (profile.subscription_status === "premium") {
    if (!profile.subscription_expires_at) {
      return { tier: "premium", daysLeft: null, isActivePaidOrTrial: true };
    }
    const exp = new Date(profile.subscription_expires_at).getTime();
    if (exp > now) {
      const daysLeft = Math.max(1, Math.ceil((exp - now) / (1000 * 60 * 60 * 24)));
      return { tier: "premium", daysLeft, isActivePaidOrTrial: true };
    }
    return { tier: "free", daysLeft: 0, isActivePaidOrTrial: false };
  }

  if (profile.subscription_status === "trial" && profile.trial_ends_at) {
    const exp = new Date(profile.trial_ends_at).getTime();
    if (exp > now) {
      const daysLeft = Math.max(1, Math.ceil((exp - now) / (1000 * 60 * 60 * 24)));
      return { tier: "trial", daysLeft, isActivePaidOrTrial: true };
    }
    return { tier: "free", daysLeft: 0, isActivePaidOrTrial: false };
  }

  return { tier: "free", daysLeft: null, isActivePaidOrTrial: false };
}

export function formatDurationCompact(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${hrs}j ${mins}m`;
  }
  if (mins > 0) {
    return `${mins}m ${secs}d`;
  }
  return `${secs}d`;
}

export function formatTimerClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}
