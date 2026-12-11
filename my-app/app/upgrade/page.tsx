import { requireStudentProfile, getGlobalSettings } from "@/lib/auth";
import { getEffectiveSubscription } from "@/lib/constants";
import { StudentShell } from "@/components/layout/StudentShell";
import { PixelBadge } from "@/components/pixel/PixelBadge";
import { UpgradeClient } from "@/components/upgrade/UpgradeClient";

export const metadata = {
  title: "Upgrade Premium",
};

export default async function UpgradePage() {
  const profile = await requireStudentProfile();
  const settings = await getGlobalSettings();
  const sub = getEffectiveSubscription(profile);

  return (
    <StudentShell profile={profile}>
      <div className="space-y-5">
        <div className="space-y-1">
          <PixelBadge variant="gold">AKTIVASI PREMIUM MANUAL</PixelBadge>
          <h1 className="font-pixel text-2xl sm:text-3xl font-bold text-[#102542]">
            Upgrade ke Berani PTN Premium
          </h1>
          <p className="text-sm text-[#102542]/80">
            Status akun saat ini:{" "}
            <strong className="uppercase">{sub.tier}</strong>. Pilih paket di
            bawah dan konfirmasi via WhatsApp Admin setelah transfer.
          </p>
        </div>

        <UpgradeClient
          studentName={profile.nickname || profile.full_name || "Pejuang PTN"}
          studentEmail={profile.email}
          adminWhatsappNumber={settings.admin_whatsapp_number}
          paymentInfo={settings.payment_info}
        />
      </div>
    </StudentShell>
  );
}
