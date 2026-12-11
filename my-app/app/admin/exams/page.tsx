import { requireAdminProfile } from "@/lib/auth";
import { getAdminDbClient } from "@/lib/supabase/admin";
import type { ExamPackage } from "@/lib/types";
import { AdminShell } from "@/components/layout/AdminShell";
import { ExamPackagesClient } from "@/components/admin/ExamPackagesClient";

export const metadata = {
  title: "Admin — Manajemen Ujian",
};

export default async function AdminExamsPage() {
  const adminProfile = await requireAdminProfile();
  const admin = await getAdminDbClient();

  const { data: packages } = await admin
    .from("exam_packages")
    .select("*")
    .order("created_at", { ascending: false });

  const { data: qRows } = await admin
    .from("questions")
    .select("package_id");

  const questionCounts: Record<string, number> = {};
  for (const row of qRows ?? []) {
    questionCounts[row.package_id] = (questionCounts[row.package_id] ?? 0) + 1;
  }

  return (
    <AdminShell adminName={adminProfile.nickname || adminProfile.email}>
      <div className="space-y-4">
        <div>
          <h1 className="font-pixel text-2xl sm:text-3xl font-bold text-[#102542]">
            Manajemen Paket Ujian & Bank Soal
          </h1>
          <p className="text-sm text-[#102542]/80">
            Buat paket Tes Diagnostik / Tryout, atur durasi tiap subtes SNBT,
            dan kelola soal terverifikasi.
          </p>
        </div>

        <ExamPackagesClient
          packages={(packages ?? []) as ExamPackage[]}
          questionCounts={questionCounts}
        />
      </div>
    </AdminShell>
  );
}
