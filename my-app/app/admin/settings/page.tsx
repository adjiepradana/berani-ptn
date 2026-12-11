import { requireAdminProfile, getGlobalSettings } from "@/lib/auth";
import { AdminShell } from "@/components/layout/AdminShell";
import { SettingsClient } from "@/components/admin/SettingsClient";

export const metadata = {
  title: "Admin — Pengaturan Global",
};

export default async function AdminSettingsPage() {
  const adminProfile = await requireAdminProfile();
  const settings = await getGlobalSettings();

  return (
    <AdminShell adminName={adminProfile.nickname || adminProfile.email}>
      <div className="space-y-4">
        <div>
          <h1 className="font-pixel text-2xl sm:text-3xl font-bold text-[#102542]">
            Pengaturan Global Platform
          </h1>
          <p className="text-sm text-[#102542]/80">
            Ubah tanggal target UTBK-SNBT, toleransi pindah tab, ambang menit
            streak, link komunitas, dan info pembayaran manual.
          </p>
        </div>

        <SettingsClient initialSettings={settings} />
      </div>
    </AdminShell>
  );
}
