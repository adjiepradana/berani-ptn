import { requireAdminProfile } from "@/lib/auth";
import { getAdminDbClient } from "@/lib/supabase/admin";
import type { Profile } from "@/lib/types";
import { AdminShell } from "@/components/layout/AdminShell";
import { UsersManagerClient } from "@/components/admin/UsersManagerClient";

export const metadata = {
  title: "Admin — Manajemen Pengguna",
};

export default async function AdminUsersPage() {
  const adminProfile = await requireAdminProfile();
  const admin = await getAdminDbClient();

  const { data: users } = await admin
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <AdminShell adminName={adminProfile.nickname || adminProfile.email}>
      <div className="space-y-4">
        <div>
          <h1 className="font-pixel text-2xl sm:text-3xl font-bold text-[#102542]">
            Manajemen Pengguna & Aktivasi Premium
          </h1>
          <p className="text-sm text-[#102542]/80">
            Cari siswa, filter status langganan, dan aktifkan paket Premium
            manual setelah verifikasi transfer/QRIS.
          </p>
        </div>

        <UsersManagerClient users={(users ?? []) as Profile[]} />
      </div>
    </AdminShell>
  );
}
