import { redirect } from "next/navigation";
import { requireStudentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getEffectiveSubscription } from "@/lib/constants";
import type { ExamAttempt, ExamPackage, Question } from "@/lib/types";
import { ExamRunner } from "@/components/tryout/ExamRunner";

export const metadata = {
  title: "Ruang Ujian SNBT",
};

export default async function TryoutExamPage({
  params,
  searchParams,
}: {
  params: Promise<{ packageId: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const { packageId } = await params;
  const query = await searchParams;
  const profile = await requireStudentProfile();
  const sub = getEffectiveSubscription(profile);
  const supabase = await createClient();

  const { data: pkg } = await supabase
    .from("exam_packages")
    .select("*")
    .eq("id", packageId)
    .eq("is_published", true)
    .single();

  if (!pkg) {
    redirect("/tryout");
  }

  // Enforce tier access
  if (pkg.access_tier !== "free" && !sub.isActivePaidOrTrial) {
    redirect("/upgrade");
  }

  // Explicitly select ONLY non-secret fields from questions (never answer keys!)
  const { data: questions } = await supabase
    .from("questions")
    .select(
      "id, package_id, order_index, subtest, topic, difficulty, question_text, image_url, options, weight, is_verified, created_at, updated_at"
    )
    .eq("package_id", packageId)
    .eq("is_verified", true)
    .order("order_index", { ascending: true });

  if (!questions || questions.length === 0) {
    redirect("/tryout");
  }

  // Find active attempt or create a fresh one
  let activeAttempt: ExamAttempt | null = null;

  if (query.new !== "1") {
    const { data: existingInProgress } = await supabase
      .from("exam_attempts")
      .select("*")
      .eq("user_id", profile.id)
      .eq("package_id", packageId)
      .eq("status", "in_progress")
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingInProgress) {
      activeAttempt = existingInProgress as ExamAttempt;
    }
  }

  if (!activeAttempt) {
    const firstSubtest = questions[0].subtest;
    const { data: created, error: createErr } = await supabase
      .from("exam_attempts")
      .insert({
        user_id: profile.id,
        package_id: packageId,
        status: "in_progress",
        current_subtest: firstSubtest,
      })
      .select("*")
      .single();

    if (createErr || !created) {
      redirect("/tryout");
    }
    activeAttempt = created as ExamAttempt;
  }

  return (
    <ExamRunner
      examPackage={pkg as ExamPackage}
      questions={questions as Question[]}
      attempt={activeAttempt}
    />
  );
}
