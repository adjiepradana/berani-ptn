"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Crown, Search, X } from "lucide-react";
import type { Profile } from "@/lib/types";
import { getEffectiveSubscription } from "@/lib/constants";
import { activatePremiumAction } from "@/app/admin/actions";
import { PixelCard } from "@/components/pixel/PixelCard";
import { PixelBadge } from "@/components/pixel/PixelBadge";
import { PixelButton } from "@/components/pixel/PixelButton";
import { PixelInput, PixelSelect } from "@/components/pixel/PixelInput";

export function UsersManagerClient({ users }: { users: Profile[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "trial" | "free" | "premium"
  >("all");

  const [selectedUser, setSelectedUser] = useState<Profile | null>(null);
  const [mode, setMode] = useState<"30" | "90" | "custom">("30");
  const [customDate, setCustomDate] = useState("2027-05-03");
  const [amountIdr, setAmountIdr] = useState("49000");
  const [notes, setNotes] = useState("Transfer / QRIS terverifikasi via WA");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filteredUsers = useMemo(() => {
    const q = search.toLowerCase().trim();
    return users.filter((u) => {
      const eff = getEffectiveSubscription(u);
      if (statusFilter !== "all" && eff.tier !== statusFilter) return false;
      if (!q) return true;
      return (
        (u.nickname ?? "").toLowerCase().includes(q) ||
        (u.full_name ?? "").toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    });
  }, [users, search, statusFilter]);

  function openModal(user: Profile) {
    setSelectedUser(user);
    setMode("30");
    setAmountIdr("49000");
    setNotes("Transfer / QRIS terverifikasi via WA");
    setErrorMsg(null);
  }

  async function handleActivate(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedUser) return;
    setSaving(true);
    setErrorMsg(null);

    const res = await activatePremiumAction({
      targetUserId: selectedUser.id,
      mode,
      customExpiryDate: mode === "custom" ? customDate : undefined,
      amountIdr: Number(amountIdr) || 0,
      notes,
    });

    if (!res.ok) {
      setErrorMsg(res.error ?? "Gagal mengaktifkan premium.");
      setSaving(false);
      return;
    }

    setSaving(false);
    setSelectedUser(null);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {/* Search & Filter */}
      <PixelCard variant="white" thickBorder>
        <div className="grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-8 relative">
            <Search className="h-4 w-4 absolute left-3 top-3.5 text-[#102542]/50" />
            <PixelInput
              placeholder="Cari nama atau email siswa..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="sm:col-span-4">
            <PixelSelect
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as "all" | "trial" | "free" | "premium"
                )
              }
            >
              <option value="all">Semua Status ({users.length})</option>
              <option value="trial">Trial Aktif</option>
              <option value="free">Gratis</option>
              <option value="premium">Premium Aktif</option>
            </PixelSelect>
          </div>
        </div>
      </PixelCard>

      {/* Users Table */}
      <PixelCard variant="white" thickBorder padding="none" className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b-2 border-[#102542] bg-[#102542] text-white font-pixel">
            <tr>
              <th className="p-3">Siswa</th>
              <th className="p-3">Status</th>
              <th className="p-3">Streak / XP</th>
              <th className="p-3">Masa Berlaku</th>
              <th className="p-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y-2 divide-[#102542]/15">
            {filteredUsers.map((u) => {
              const eff = getEffectiveSubscription(u);
              return (
                <tr key={u.id} className="hover:bg-[#F7FCFF]">
                  <td className="p-3">
                    <p className="font-bold">
                      {u.nickname || u.full_name || "Tanpa Nama"}{" "}
                      {u.role === "admin" && (
                        <PixelBadge variant="navy" className="ml-1">
                          ADMIN
                        </PixelBadge>
                      )}
                    </p>
                    <p className="text-xs text-[#102542]/70">{u.email}</p>
                    <p className="text-xs text-[#102542]/60">
                      {u.education_status || "-"} • {u.target_ptn_1 || "-"}
                    </p>
                  </td>
                  <td className="p-3">
                    <PixelBadge
                      variant={
                        eff.tier === "premium"
                          ? "gold"
                          : eff.tier === "trial"
                            ? "cyan"
                            : "white"
                      }
                    >
                      {eff.tier.toUpperCase()}
                    </PixelBadge>
                  </td>
                  <td className="p-3 font-pixel text-sm">
                    {u.current_streak}h • {u.xp} XP
                  </td>
                  <td className="p-3 text-xs">
                    {eff.tier === "premium" && u.subscription_expires_at
                      ? new Date(u.subscription_expires_at).toLocaleDateString(
                          "id-ID"
                        )
                      : eff.tier === "trial" && u.trial_ends_at
                        ? `Trial s/d ${new Date(
                            u.trial_ends_at
                          ).toLocaleDateString("id-ID")}`
                        : "-"}
                  </td>
                  <td className="p-3 text-right">
                    <PixelButton
                      type="button"
                      variant="gold"
                      size="sm"
                      onClick={() => openModal(u)}
                    >
                      <Crown className="h-3.5 w-3.5" />
                      {eff.tier === "premium" ? "Perpanjang" : "Aktivasi Premium"}
                    </PixelButton>
                  </td>
                </tr>
              );
            })}
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan={5} className="p-6 text-center text-[#102542]/70">
                  Tidak ada pengguna yang cocok dengan filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </PixelCard>

      {/* Activate Premium Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#102542]/80 p-4">
          <PixelCard variant="white" thickBorder className="w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-pixel text-xl font-bold">
                Aktivasi / Perpanjang Premium
              </h2>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="border-2 border-[#102542] p-1 hover:bg-[#FFE3EA] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="border-2 border-[#102542] bg-[#E6F7FD] p-2.5 text-xs">
              <p className="font-bold">
                {selectedUser.nickname || selectedUser.full_name}
              </p>
              <p>{selectedUser.email}</p>
            </div>

            {errorMsg && (
              <div className="border-2 border-[#102542] bg-[#FF5E7E] p-2.5 text-xs font-bold text-white">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleActivate} className="space-y-3">
              <div>
                <label className="font-pixel mb-1 block text-sm font-bold">
                  Durasi Paket
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "30" as const, label: "30 Hari", price: "49000" },
                    { id: "90" as const, label: "90 Hari", price: "129000" },
                    { id: "custom" as const, label: "Custom", price: "129000" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setMode(opt.id);
                        setAmountIdr(opt.price);
                      }}
                      className={`font-pixel border-2 border-[#102542] py-2 text-xs font-bold cursor-pointer ${
                        mode === opt.id
                          ? "bg-[#FFD166] shadow-[2px_2px_0px_#102542]"
                          : "bg-white hover:bg-[#F7FCFF]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {mode === "custom" && (
                <div>
                  <label className="font-pixel mb-1 block text-sm font-bold">
                    Aktif Sampai Tanggal
                  </label>
                  <PixelInput
                    type="date"
                    required
                    value={customDate}
                    onChange={(e) => setCustomDate(e.target.value)}
                  />
                </div>
              )}

              <div>
                <label className="font-pixel mb-1 block text-sm font-bold">
                  Nominal Pembayaran (IDR)
                </label>
                <PixelInput
                  type="number"
                  min={0}
                  required
                  value={amountIdr}
                  onChange={(e) => setAmountIdr(e.target.value)}
                />
              </div>

              <div>
                <label className="font-pixel mb-1 block text-sm font-bold">
                  Catatan Pembayaran
                </label>
                <PixelInput
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Transfer BCA / QRIS terverifikasi"
                />
              </div>

              <PixelButton
                type="submit"
                variant="green"
                fullWidth
                disabled={saving}
              >
                {saving ? "Menyimpan..." : "Simpan & Aktifkan Premium"}
              </PixelButton>
            </form>
          </PixelCard>
        </div>
      )}
    </div>
  );
}
