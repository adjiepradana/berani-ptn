export type UserRole = "student" | "admin";

export type EducationStatus =
  | "Kelas 10"
  | "Kelas 11"
  | "Kelas 12"
  | "Gap Year"
  | "Semi-gap";

export type SubscriptionStatus = "trial" | "free" | "premium";

export type SubtestCode = "PU" | "PPU" | "PBM" | "PK" | "LBI" | "LBE" | "PM";

export type QuestionDifficulty = "Mudah" | "Sedang" | "Sulit";

export type OptionKey = "A" | "B" | "C" | "D" | "E";

export interface QuestionOption {
  key: OptionKey;
  text: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  nickname: string | null;
  avatar_url: string | null;
  role: UserRole;
  education_status: EducationStatus | null;
  school_name: string | null;
  city: string | null;
  target_ptn_1: string | null;
  target_prodi_1: string | null;
  target_ptn_2: string | null;
  target_prodi_2: string | null;
  daily_target_minutes: number;
  parental_consent_accepted: boolean;
  parental_consent_at: string | null;
  privacy_policy_accepted: boolean;
  onboarding_completed: boolean;
  subscription_status: SubscriptionStatus;
  trial_started_at: string | null;
  trial_ends_at: string | null;
  subscription_expires_at: string | null;
  xp: number;
  level: number;
  current_streak: number;
  longest_streak: number;
  last_streak_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface LockInSession {
  id: string;
  user_id: string;
  subject: string;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number;
  status:
    | "active"
    | "completed"
    | "aborted_tab_switch"
    | "aborted_afk"
    | "cancelled";
  xp_earned: number;
  afk_checks_passed: number;
  tab_switches: number;
  created_at: string;
}

export interface ExamPackage {
  id: string;
  title: string;
  description: string | null;
  type: "diagnostic" | "tryout";
  access_tier: "free" | "trial" | "premium";
  is_published: boolean;
  subtest_durations: Record<SubtestCode, number>;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Question {
  id: string;
  package_id: string;
  order_index: number;
  subtest: SubtestCode;
  topic: string;
  difficulty: QuestionDifficulty;
  question_text: string;
  image_url: string | null;
  options: QuestionOption[];
  weight: number;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface QuestionAnswer {
  question_id: string;
  correct_option: OptionKey;
  explanation_text: string;
  updated_at: string;
}

export interface SubtestScoreBreakdown {
  subtest: SubtestCode;
  total: number;
  correct: number;
  wrong: number;
  empty: number;
  score: number;
  accuracy: number;
}

export interface ExamAttempt {
  id: string;
  user_id: string;
  package_id: string;
  status: "in_progress" | "submitted";
  answers: Record<string, OptionKey>;
  flagged_questions: string[];
  current_subtest: SubtestCode | null;
  subtest_remaining_seconds: Record<string, number>;
  score_total: number | null;
  subtest_scores: Record<string, SubtestScoreBreakdown>;
  correct_count: number;
  wrong_count: number;
  empty_count: number;
  started_at: string;
  submitted_at: string | null;
  updated_at: string;
}

export interface ManualPayment {
  id: string;
  user_id: string;
  admin_id: string | null;
  package_name: string;
  amount_idr: number;
  duration_days: number;
  expires_at: string;
  notes: string | null;
  created_at: string;
}

export interface LockInScheduleItem {
  day: string;
  time: string;
  title: string;
}

export interface PaymentInfo {
  qris_label: string;
  bank_name: string;
  account_number: string;
  account_holder: string;
}

export interface GlobalSettings {
  utbk_target_date: string;
  tab_switch_tolerance_seconds: number;
  daily_streak_min_minutes: number;
  afk_check_interval_minutes: number;
  discord_invite_url: string;
  whatsapp_group_url: string;
  admin_whatsapp_number: string;
  payment_info: PaymentInfo;
  lockin_schedule: LockInScheduleItem[];
}
