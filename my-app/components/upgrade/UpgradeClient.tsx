"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle, Crown, QrCode } from "lucide-react";
import { UPGRADE_PLANS } from "@/lib/constants";
import type { PaymentInfo } from "@/lib/types";
import { PixelCard } from "@/components/pixel/PixelCard";
import { PixelButton } from "@/components/pixel/PixelButton";
import { PixelBadge } from "@/components/pixel/PixelBadge";

interface UpgradeClientProps {
  studentName: string;
  studentEmail: string;
  adminWhatsappNumber: string;
  paymentInfo: PaymentInfo;
}

export function UpgradeClient({
  studentName,
  studentEmail,
  adminWhatsappNumber,
  paymentInfo,
}: UpgradeClientProps) {
  const [selectedPlanId, setSelectedPlanId] = useState(UPGRADE_PLANS[1].id);
  const [copiedRek, setCopiedRek] = useState(false);
  const [copiedParent, setCopiedParent] = useState(false);

  const selectedPlan =
    UPGRADE_PLANS.find((p) => p.id === selectedPlanId) ?? UPGRADE_PLANS[0];

  const cleanWa = adminWhatsappNumber.replace(/\D/g, "") || "6281234567890";

  const waMessage = `Halo Admin Berani PTN! Saya ingin konfirmasi pembayaran aktivasi Premium:\n\nNama: ${studentName}\nEmail Akun: ${studentEmail}\nPaket Dipilih: ${selectedPlan.name} (${selectedPlan.priceLabel})\n\nMohon dibantu aktivasi setelah bukti transfer saya kirimkan. Terima kasih!`;

  const waHref = `https://wa.me/${cleanWa}?text=${encodeURIComponent(waMessage)}`;

  const parentSummary = `Ringkasan Paket Belajar Berani PTN:\n- Nama Siswa: ${studentName}\n- Akun: ${studentEmail}\n- Paket: ${selectedPlan.name} (${selectedPlan.priceLabel}, ${selectedPlan.durationLabel})\n- Transfer ke ${paymentInfo.bank_name} ${paymentInfo.account_number} a.n. ${paymentInfo.account_holder}\n- Setelah transfer, konfirmasi ke WA Admin: https://wa.me/${cleanWa}`;

  function copyText(value: string, setter: (v: boolean) => void) {
    navigator.clipboard.writeText(value);
    setter(true);
    setTimeout(() => setter(false), 2000);
  }

  return (
    <div className="space-y-6">
      {/* Plan Selection Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {UPGRADE_PLANS.map((plan) => {
          const isSelected = plan.id === selectedPlanId;
          return (
            <PixelCard
              key={plan.id}
              variant={isSelected ? "gold" : "white"}
              thickBorder
              className="flex flex-col justify-between gap-4 cursor-pointer"
              onClick={() => setSelectedPlanId(plan.id)}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <PixelBadge variant={plan.highlight ? "green" : "cyan"}>
                    {plan.badge}
                  </PixelBadge>
                  {isSelected && <PixelBadge variant="navy">DIPILIH</PixelBadge>}
                </div>
                <h2 className="font-pixel text-2xl font-bold">{plan.name}</h2>
                <div className="flex items-baseline gap-2">
                  <span className="font-pixel text-3xl font-bold">
                    {plan.priceLabel}
                  </span>
                  <span className="text-xs font-bold text-[#102542]/75">
                    / {plan.durationLabel}
                  </span>
                </div>
                <ul className="mt-3 space-y-2 text-sm">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="h-4 w-4 shrink-0 text-[#102542] mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <PixelButton
                type="button"
                variant={isSelected ? "navy" : "white"}
                fullWidth
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedPlanId(plan.id);
                }}
              >
                <Crown className="h-4 w-4" />
                {isSelected ? "Paket Dipilih" : "Pilih Paket Ini"}
              </PixelButton>
            </PixelCard>
          );
        })}
      </div>

      {/* Payment Instructions: QRIS + Bank Transfer */}
      <div className="grid gap-4 md:grid-cols-2">
        <PixelCard variant="white" thickBorder className="space-y-3">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5" />
            <h3 className="font-pixel text-xl font-bold">Pembayaran QRIS</h3>
          </div>
          <div className="border-2 border-[#102542] bg-[#F7FCFF] p-4 flex flex-col items-center justify-center text-center space-y-2">
            {/* Crisp SVG QRIS Placeholder */}
            <div className="h-40 w-40 border-4 border-[#102542] bg-white p-2 grid grid-cols-5 grid-rows-5 gap-1">
              {[
                1, 1, 1, 0, 1,
                1, 0, 1, 1, 0,
                1, 1, 1, 0, 1,
                0, 1, 0, 1, 1,
                1, 0, 1, 1, 1,
              ].map((cell, i) => (
                <div
                  key={i}
                  className={cell ? "bg-[#102542]" : "bg-[#E6F7FD]"}
                />
              ))}
            </div>
            <p className="font-pixel text-base font-bold">
              {paymentInfo.qris_label}
            </p>
            <p className="text-xs text-[#102542]/75">
              Scan menggunakan GoPay, OVO, DANA, ShopeePay, atau Mobile Banking,
              lalu simpan bukti bayar.
            </p>
          </div>
        </PixelCard>

        <PixelCard variant="sky" thickBorder className="space-y-4">
          <h3 className="font-pixel text-xl font-bold">
            Transfer Bank & Konfirmasi
          </h3>

          <div className="border-2 border-[#102542] bg-white p-3.5 space-y-2">
            <p className="text-xs font-bold uppercase text-[#102542]/70">
              Rekening Tujuan
            </p>
            <p className="font-pixel text-xl font-bold">
              {paymentInfo.bank_name} — {paymentInfo.account_number}
            </p>
            <p className="text-sm font-semibold">
              a.n. {paymentInfo.account_holder}
            </p>
            <p className="text-sm font-bold text-[#102542]">
              Nominal: {selectedPlan.priceLabel}
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              <PixelButton
                type="button"
                variant="white"
                size="sm"
                onClick={() => copyText(paymentInfo.account_number, setCopiedRek)}
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedRek ? "Nomor Disalin!" : "Salin No. Rekening"}
              </PixelButton>

              <PixelButton
                type="button"
                variant="cyan"
                size="sm"
                onClick={() => copyText(parentSummary, setCopiedParent)}
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedParent ? "Ringkasan Disalin!" : "Kirim ke Orang Tua"}
              </PixelButton>
            </div>
          </div>

          <a href={waHref} target="_blank" rel="noopener noreferrer" className="block">
            <PixelButton type="button" variant="green" size="lg" fullWidth>
              <MessageCircle className="h-5 w-5" />
              Konfirmasi Pembayaran via WhatsApp
            </PixelButton>
          </a>
          <p className="text-xs text-[#102542]/80">
            Pesan WhatsApp otomatis berisi Nama, Email akun ({studentEmail}),
            dan paket ({selectedPlan.name}) agar Admin bisa langsung mengaktifkan
            akunmu.
          </p>
        </PixelCard>
      </div>
    </div>
  );
}
