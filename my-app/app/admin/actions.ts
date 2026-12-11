"use server";

import { revalidatePath } from "next/cache";
import { requireAdminProfile } from "@/lib/auth";
import { getAdminDbClient } from "@/lib/supabase/admin";
import type {
  LockInScheduleItem,
  OptionKey,
  PaymentInfo,
  QuestionDifficulty,
  QuestionOption,
  SubtestCode,
} from "@/lib/types";

export async function activatePremiumAction(input: {
  targetUserId: string;
  mode: "30" | "90" | "custom";
  customExpiryDate?: string;
  amountIdr: number;
  notes: string;
}) {
  const adminProfile = await requireAdminProfile();
  const admin = await getAdminDbClient();

  const { data: targetUser } = await admin
    .from("profiles")
    .select("id, subscription_status, subscription_expires_at")
    .eq("id", input.targetUserId)
    .single();

  if (!targetUser) {
    return { ok: false, error: "Pengguna tidak ditemukan." };
  }

  const now = new Date();
  let baseDate = now;
  if (
    targetUser.subscription_status === "premium" &&
    targetUser.subscription_expires_at
  ) {
    const existingExp = new Date(targetUser.subscription_expires_at);
    if (existingExp > now) {
      baseDate = existingExp;
    }
  }

  let expiresAt: Date;
  let durationDays: number;
  let packageName: string;

  if (input.mode === "custom" && input.customExpiryDate) {
    expiresAt = new Date(`${input.customExpiryDate}T23:59:59+07:00`);
    if (Number.isNaN(expiresAt.getTime()) || expiresAt <= now) {
      return {
        ok: false,
        error: "Tanggal kedaluwarsa kustom harus di masa depan.",
      };
    }
    durationDays = Math.max(
      1,
      Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    );
    packageName = `Premium Kustom (${input.customExpiryDate})`;
  } else {
    durationDays = input.mode === "90" ? 90 : 30;
    expiresAt = new Date(
      baseDate.getTime() + durationDays * 24 * 60 * 60 * 1000
    );
    packageName =
      durationDays === 90
        ? "Paket Musiman / 90 Hari"
        : "Paket Bulanan (30 Hari)";
  }

  const { error: updateErr } = await admin
    .from("profiles")
    .update({
      subscription_status: "premium",
      subscription_expires_at: expiresAt.toISOString(),
    })
    .eq("id", input.targetUserId);

  if (updateErr) {
    return { ok: false, error: updateErr.message };
  }

  const { error: logErr } = await admin.from("manual_payments").insert({
    user_id: input.targetUserId,
    admin_id: adminProfile.id,
    package_name: packageName,
    amount_idr: Math.max(0, Math.round(Number(input.amountIdr) || 0)),
    duration_days: durationDays,
    expires_at: expiresAt.toISOString(),
    notes: input.notes.trim() || null,
  });

  if (logErr) {
    return { ok: false, error: logErr.message };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/users");
  return { ok: true };
}

export async function saveExamPackageAction(input: {
  id?: string;
  title: string;
  description: string;
  type: "diagnostic" | "tryout";
  access_tier: "free" | "trial" | "premium";
  is_published: boolean;
  subtest_durations: Record<SubtestCode, number>;
}) {
  const adminProfile = await requireAdminProfile();
  const admin = await getAdminDbClient();

  if (!input.title.trim()) {
    return { ok: false, error: "Judul paket ujian wajib diisi." };
  }

  const payload = {
    title: input.title.trim(),
    description: input.description.trim() || null,
    type: input.type,
    access_tier: input.access_tier,
    is_published: input.is_published,
    subtest_durations: input.subtest_durations,
  };

  if (input.id) {
    const { error } = await admin
      .from("exam_packages")
      .update(payload)
      .eq("id", input.id);
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await admin.from("exam_packages").insert({
      ...payload,
      created_by: adminProfile.id,
    });
    if (error) return { ok: false, error: error.message };
  }

  revalidatePath("/admin/exams");
  revalidatePath("/tryout");
  return { ok: true };
}

export async function deleteExamPackageAction(packageId: string) {
  await requireAdminProfile();
  const admin = await getAdminDbClient();

  const { error } = await admin
    .from("exam_packages")
    .delete()
    .eq("id", packageId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/exams");
  revalidatePath("/tryout");
  return { ok: true };
}

export async function saveQuestionAction(input: {
  id?: string;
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
  correct_option: OptionKey;
  explanation_text: string;
}) {
  await requireAdminProfile();
  const admin = await getAdminDbClient();

  if (!input.question_text.trim()) {
    return { ok: false, error: "Teks soal wajib diisi." };
  }

  let questionId = input.id;

  const qPayload = {
    package_id: input.package_id,
    order_index: Math.max(1, Math.round(Number(input.order_index) || 1)),
    subtest: input.subtest,
    topic: input.topic.trim() || "Umum",
    difficulty: input.difficulty,
    question_text: input.question_text.trim(),
    image_url: input.image_url?.trim() || null,
    options: input.options,
    weight: Math.max(0.1, Number(input.weight) || 1),
    is_verified: input.is_verified,
  };

  if (questionId) {
    const { error } = await admin
      .from("questions")
      .update(qPayload)
      .eq("id", questionId);
    if (error) return { ok: false, error: error.message };
  } else {
    const { data, error } = await admin
      .from("questions")
      .insert(qPayload)
      .select("id")
      .single();
    if (error || !data) {
      return { ok: false, error: error?.message ?? "Gagal menambah soal." };
    }
    questionId = data.id;
  }

  const { error: ansErr } = await admin.from("question_answers").upsert(
    {
      question_id: questionId,
      correct_option: input.correct_option,
      explanation_text: input.explanation_text.trim(),
    },
    { onConflict: "question_id" }
  );

  if (ansErr) {
    return { ok: false, error: ansErr.message };
  }

  revalidatePath(`/admin/exams/${input.package_id}`);
  revalidatePath(`/tryout/${input.package_id}`);
  return { ok: true };
}

export async function toggleQuestionVerifiedAction(
  questionId: string,
  packageId: string,
  isVerified: boolean
) {
  await requireAdminProfile();
  const admin = await getAdminDbClient();

  const { error } = await admin
    .from("questions")
    .update({ is_verified: isVerified })
    .eq("id", questionId);

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/admin/exams/${packageId}`);
  return { ok: true };
}

export async function deleteQuestionAction(questionId: string, packageId: string) {
  await requireAdminProfile();
  const admin = await getAdminDbClient();

  const { error } = await admin.from("questions").delete().eq("id", questionId);
  if (error) return { ok: false, error: error.message };

  revalidatePath(`/admin/exams/${packageId}`);
  return { ok: true };
}

export interface BulkQuestionItem {
  subtest: SubtestCode;
  topic: string;
  difficulty: QuestionDifficulty;
  question_text: string;
  image_url?: string | null;
  options: QuestionOption[];
  correct_option: OptionKey;
  explanation_text: string;
  weight?: number;
  is_verified?: boolean;
}

export async function bulkImportQuestionsAction(
  packageId: string,
  items: BulkQuestionItem[]
) {
  await requireAdminProfile();
  const admin = await getAdminDbClient();

  if (!items || items.length === 0) {
    return { ok: false, error: "Daftar soal impor kosong." };
  }

  const { count } = await admin
    .from("questions")
    .select("*", { count: "exact", head: true })
    .eq("package_id", packageId);

  let nextOrder = (count ?? 0) + 1;

  for (const item of items) {
    const { data: inserted, error: qErr } = await admin
      .from("questions")
      .insert({
        package_id: packageId,
        order_index: nextOrder++,
        subtest: item.subtest,
        topic: item.topic || "Umum",
        difficulty: item.difficulty || "Sedang",
        question_text: item.question_text,
        image_url: item.image_url ?? null,
        options: item.options,
        weight: item.weight && item.weight > 0 ? item.weight : 1,
        is_verified: Boolean(item.is_verified),
      })
      .select("id")
      .single();

    if (qErr || !inserted) {
      return {
        ok: false,
        error: `Gagal mengimpor soal urutan ${nextOrder - 1}: ${qErr?.message}`,
      };
    }

    const { error: aErr } = await admin.from("question_answers").insert({
      question_id: inserted.id,
      correct_option: item.correct_option,
      explanation_text: item.explanation_text ?? "",
    });

    if (aErr) {
      return { ok: false, error: aErr.message };
    }
  }

  revalidatePath(`/admin/exams/${packageId}`);
  return { ok: true, importedCount: items.length };
}

export async function saveGlobalSettingsAction(input: {
  utbk_target_date: string;
  tab_switch_tolerance_seconds: number;
  daily_streak_min_minutes: number;
  afk_check_interval_minutes: number;
  discord_invite_url: string;
  whatsapp_group_url: string;
  admin_whatsapp_number: string;
  payment_info: PaymentInfo;
  lockin_schedule: LockInScheduleItem[];
}) {
  await requireAdminProfile();
  const admin = await getAdminDbClient();

  const rows = [
    { key: "utbk_target_date", value: input.utbk_target_date },
    {
      key: "tab_switch_tolerance_seconds",
      value: Math.max(5, Math.round(input.tab_switch_tolerance_seconds)),
    },
    {
      key: "daily_streak_min_minutes",
      value: Math.max(5, Math.round(input.daily_streak_min_minutes)),
    },
    {
      key: "afk_check_interval_minutes",
      value: Math.max(5, Math.round(input.afk_check_interval_minutes)),
    },
    { key: "discord_invite_url", value: input.discord_invite_url.trim() },
    { key: "whatsapp_group_url", value: input.whatsapp_group_url.trim() },
    {
      key: "admin_whatsapp_number",
      value: input.admin_whatsapp_number.replace(/\D/g, ""),
    },
    { key: "payment_info", value: input.payment_info },
    { key: "lockin_schedule", value: input.lockin_schedule },
  ];

  const { error } = await admin
    .from("app_settings")
    .upsert(rows, { onConflict: "key" });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin/settings");
  revalidatePath("/dashboard");
  revalidatePath("/lock-in");
  revalidatePath("/community");
  revalidatePath("/upgrade");
  return { ok: true };
}
