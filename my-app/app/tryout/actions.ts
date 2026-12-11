"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { OptionKey, SubtestCode } from "@/lib/types";

export async function syncExamProgressAction(input: {
  attemptId: string;
  answers: Record<string, OptionKey>;
  flaggedQuestions: string[];
  currentSubtest: SubtestCode;
  subtestRemainingSeconds: Record<string, number>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Unauthorized" };
  }

  const { error } = await supabase
    .from("exam_attempts")
    .update({
      answers: input.answers,
      flagged_questions: input.flaggedQuestions,
      current_subtest: input.currentSubtest,
      subtest_remaining_seconds: input.subtestRemainingSeconds,
    })
    .eq("id", input.attemptId)
    .eq("user_id", user.id)
    .eq("status", "in_progress");

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function submitExamAttempt(input: {
  attemptId: string;
  answers: Record<string, OptionKey>;
  flaggedQuestions: string[];
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sesi login tidak ditemukan." };
  }

  const { data: attemptId, error } = await supabase.rpc(
    "submit_exam_attempt",
    {
      p_attempt_id: input.attemptId,
      p_answers: input.answers,
      p_flagged_questions: input.flaggedQuestions,
    }
  );

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/dashboard");
  revalidatePath("/tryout");
  revalidatePath(`/tryout/result/${input.attemptId}`);

  return { ok: true, attemptId: (attemptId as string) ?? input.attemptId };
}
