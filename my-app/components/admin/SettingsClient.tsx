"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Plus, Trash2, CheckCircle2 } from "lucide-react";
import type { GlobalSettings, LockInScheduleItem } from "@/lib/types";
import { saveGlobalSettingsAction } from "@/app/admin/actions";
import { PixelCard } from "@/components/pixel/PixelCard";
import { PixelButton } from "@/components/pixel/PixelButton";
import { PixelInput } from "@/components/pixel/PixelInput";

export function SettingsClient({
  initialSettings,
}: {
  initialSettings: GlobalSettings;
}) {
  const router = useRouter();

  const [utbkDate, setUtbkDate] = useState(
    initialSettings.utbk_target_date.slice(0, 16)
  );
  const [tabTolerance, setTabTolerance] = useState(
    String(initialSettings.tab_switch_tolerance_seconds)
  );
  const [streakMinMinutes, setStreakMinMinutes] = useState(
    String(initialSettings.daily_streak_min_minutes)
  );
  const [afkIntervalMinutes, setAfkIntervalMinutes] = useState(
    String(initialSettings.afk_check_interval_minutes)
  );
  const [discordUrl, setDiscordUrl] = useState(
    initialSettings.discord_invite_url
  );
  const [whatsappGroupUrl, setWhatsappGroupUrl] = useState(
    initialSettings.whatsapp_group_url
  );
  const [adminWa, setAdminWa] = useState(initialSettings.admin_whatsapp_number);
  const [qrisLabel, setQrisLabel] = useState(
    initialSettings.payment_info.qris_label
  );
  const [bankName, setBankName] = useState(
    initialSettings.payment_info.bank_name
  );
  const [accountNumber, setAccountNumber] = useState(
    initialSettings.payment_info.account_number
  );
  const [accountHolder, setAccountHolder] = useState(
    initialSettings.payment_info.account_holder
  );
  const [schedule, setSchedule] = useState<LockInScheduleItem[]>(
    initialSettings.lockin_schedule
  );

  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(false);
    setErrorMsg(null);

    const isoTarget = utbkDate.includes("+")
      ? utbkDate
      : `${utbkDate}:00+07:00`;

    const res = await saveGlobalSettingsAction({
      utbk_target_date: isoTarget,
      tab_switch_tolerance_seconds: Number(tabTolerance) || 30,
      daily_streak_min_minutes: Number(streakMinMinutes) || 25,
      afk_check_interval_minutes: Number(afkIntervalMinutes) || 25,
      discord_invite_url: discordUrl,
      whatsapp_group_url: whatsappGroupUrl,
      admin_whatsapp_number: adminWa,
      payment_info: {
        qris_label: qrisLabel,
        bank_name: bankName,
        account_number: accountNumber,
        account_holder: accountHolder,
      },
      lockin_schedule: schedule,
    });

    if (!res.ok) {
      setErrorMsg(res.error ?? "Gagal menyimpan pengaturan.");
      setSaving(false);
      return;
    }

    setSaving(false);
    setSavedBanner(true);
    router.refresh();
  }

  return (
    <form onSubmit={handleSave} className="space-y-5">
      {savedBanner && (
        <PixelCard variant="green" thickBorder>
          <p className="font-pixel text-base font-bold flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5" />
            Pengaturan global berhasil disimpan!
          </p>
        </PixelCard>
      )}

      {errorMsg && (
        <div className="border-2 border-[#102542] bg-[#FF5E7E] p-3 text-sm font-bold text-white">
          {errorMsg}
        </div>
      )}

      <PixelCard variant="white" thickBorder className="space-y-4">
        <h2 className="font-pixel text-xl font-bold">
          Target UTBK & Aturan Lock-in
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="font-pixel mb-1 block text-xs font-bold">
              Tanggal Target UTBK-SNBT (WIB)
            </label>
            <PixelInput
              type="datetime-local"
              value={utbkDate}
              onChange={(e) => setUtbkDate(e.target.value)}
            />
          </div>
          <div>
            <label className="font-pixel mb-1 block text-xs font-bold">
              Toleransi Pindah Tab (Detik)
            </label>
            <PixelInput
              type="number"
              min={5}
              max={300}
              value={tabTolerance}
              onChange={(e) => setTabTolerance(e.target.value)}
            />
          </div>
          <div>
            <label className="font-pixel mb-1 block text-xs font-bold">
              Minimum Menit Harian untuk Streak
            </label>
            <PixelInput
              type="number"
              min={5}
              max={240}
              value={streakMinMinutes}
              onChange={(e) => setStreakMinMinutes(e.target.value)}
            />
          </div>
          <div>
            <label className="font-pixel mb-1 block text-xs font-bold">
              Interval Cek Anti-AFK (Menit)
            </label>
            <PixelInput
              type="number"
              min={5}
              max={120}
              value={afkIntervalMinutes}
              onChange={(e) => setAfkIntervalMinutes(e.target.value)}
            />
          </div>
        </div>
      </PixelCard>

      <PixelCard variant="white" thickBorder className="space-y-4">
        <h2 className="font-pixel text-xl font-bold">
          Komunitas & Pembayaran Manual
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="font-pixel mb-1 block text-xs font-bold">
              URL Undangan Discord
            </label>
            <PixelInput
              value={discordUrl}
              onChange={(e) => setDiscordUrl(e.target.value)}
            />
          </div>
          <div>
            <label className="font-pixel mb-1 block text-xs font-bold">
              URL Grup WhatsApp / Telegram
            </label>
            <PixelInput
              value={whatsappGroupUrl}
              onChange={(e) => setWhatsappGroupUrl(e.target.value)}
            />
          </div>
          <div>
            <label className="font-pixel mb-1 block text-xs font-bold">
              Nomor WhatsApp Admin Konfirmasi (Format 628...)
            </label>
            <PixelInput
              value={adminWa}
              onChange={(e) => setAdminWa(e.target.value)}
            />
          </div>
          <div>
            <label className="font-pixel mb-1 block text-xs font-bold">
              Label Merchant QRIS
            </label>
            <PixelInput
              value={qrisLabel}
              onChange={(e) => setQrisLabel(e.target.value)}
            />
          </div>
          <div>
            <label className="font-pixel mb-1 block text-xs font-bold">
              Nama Bank
            </label>
            <PixelInput
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
            />
          </div>
          <div>
            <label className="font-pixel mb-1 block text-xs font-bold">
              Nomor Rekening
            </label>
            <PixelInput
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-pixel mb-1 block text-xs font-bold">
              Nama Pemilik Rekening
            </label>
            <PixelInput
              value={accountHolder}
              onChange={(e) => setAccountHolder(e.target.value)}
            />
          </div>
        </div>
      </PixelCard>

      <PixelCard variant="white" thickBorder className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-pixel text-xl font-bold">
            Jadwal Sesi Lock-in Bareng
          </h2>
          <PixelButton
            type="button"
            variant="cyan"
            size="sm"
            onClick={() =>
              setSchedule((prev) => [
                ...prev,
                { day: "Minggu", time: "19:00 - 20:30 WIB", title: "Sesi Baru" },
              ])
            }
          >
            <Plus className="h-4 w-4" /> Tambah Jadwal
          </PixelButton>
        </div>

        <div className="space-y-2.5">
          {schedule.map((item, idx) => (
            <div
              key={idx}
              className="grid gap-2 sm:grid-cols-12 items-center border-2 border-[#102542] bg-[#F7FCFF] p-2.5"
            >
              <div className="sm:col-span-3">
                <PixelInput
                  placeholder="Hari"
                  value={item.day}
                  onChange={(e) =>
                    setSchedule((prev) =>
                      prev.map((s, i) =>
                        i === idx ? { ...s, day: e.target.value } : s
                      )
                    )
                  }
                />
              </div>
              <div className="sm:col-span-3">
                <PixelInput
                  placeholder="Waktu"
                  value={item.time}
                  onChange={(e) =>
                    setSchedule((prev) =>
                      prev.map((s, i) =>
                        i === idx ? { ...s, time: e.target.value } : s
                      )
                    )
                  }
                />
              </div>
              <div className="sm:col-span-5">
                <PixelInput
                  placeholder="Judul Sesi"
                  value={item.title}
                  onChange={(e) =>
                    setSchedule((prev) =>
                      prev.map((s, i) =>
                        i === idx ? { ...s, title: e.target.value } : s
                      )
                    )
                  }
                />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                <PixelButton
                  type="button"
                  variant="coral"
                  size="sm"
                  onClick={() =>
                    setSchedule((prev) => prev.filter((_, i) => i !== idx))
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </PixelButton>
              </div>
            </div>
          ))}
        </div>
      </PixelCard>

      <PixelButton type="submit" variant="gold" size="lg" disabled={saving}>
        <Save className="h-5 w-5" />
        {saving ? "Menyimpan Pengaturan..." : "Simpan Semua Pengaturan"}
      </PixelButton>
    </form>
  );
}
