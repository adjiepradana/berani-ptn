import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdminProfile } from "@/lib/auth";
import { getAdminDbClient } from "@/lib/supabase/admin";
import type { ExamPackage, OptionKey, Question } from "@/lib/types";
import { AdminShell } from "@/components/layout/AdminShell";
import { PixelButton } from "@/components/pixel/PixelButton";
import {
  PackageQuestionsClient,
  type QuestionWithAnswer,
} from "@/components/admin/PackageQuestionsClient";

export const metadata = {
  title: "Admin — Kelola Soal Paket",
};

export default async function AdminPackageQuestionsPage({
  params,
}: {
  params: Promise<{ packageId: string }>;
}) {
  const { packageId } = await params;
  const adminProfile = await requireAdminProfile();
  const admin = await getAdminDbClient();

  const { data: pkg } = await admin
    .from("exam_packages")
    .select("*")
    .eq("id", packageId)
    .single();

  if (!pkg) {
    redirect("/admin/exams");
  }

  const { data: questionsData } = await admin
    .from("questions")
    .select("*")
    .eq("package_id", packageId)
    .order("order_index", { ascending: true });

  const questions = (questionsData ?? []) as Question[];
  const qIds = questions.map((q) => q.id);

  const ansMap = new Map<
    string,
    { correct_option: OptionKey; explanation_text: string }
  >();
  if (qIds.length > 0) {
    const { data: ansRows } = await admin
      .from("question_answers")
      .select("question_id, correct_option, explanation_text")
      .in("question_id", qIds);
    for (const row of ansRows ?? []) {
      ansMap.set(row.question_id, {
        correct_option: row.correct_option as OptionKey,
        explanation_text: row.explanation_text,
      });
    }
  }

  const combined: QuestionWithAnswer[] = questions.map((q) => {
    const ans = ansMap.get(q.id);
    return {
      ...q,
      correct_option: ans?.correct_option ?? "A",
      explanation_text: ans?.explanation_text ?? "",
    };
  });

  return (
    <AdminShell adminName={adminProfile.nickname || adminProfile.email}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/admin/exams">
            <PixelButton variant="white" size="sm">
              <ArrowLeft className="h-4 w-4" /> Kembali ke Daftar Paket
            </PixelButton>
          </Link>
        </div>

        <div>
          <h1 className="font-pixel text-2xl sm:text-3xl font-bold text-[#102542]">
            {pkg.title}
          </h1>
          <p className="text-sm text-[#102542]/80">
            Kelola butir soal, preview rumus KaTeX, kunci jawaban, dan impor
            massal JSON/CSV.
          </p>
        </div>

        <PackageQuestionsClient
          examPackage={pkg as ExamPackage}
          questions={combined}
        />
      </div>
    </AdminShell>
  );
}
