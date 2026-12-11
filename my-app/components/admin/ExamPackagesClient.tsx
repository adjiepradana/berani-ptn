"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Edit3, Trash2, BookOpen, X } from "lucide-react";
import { SUBTESTS } from "@/lib/constants";
import type { ExamPackage, SubtestCode } from "@/lib/types";
import {
  saveExamPackageAction,
  deleteExamPackageAction,
} from "@/app/admin/actions";
import { PixelCard } from "@/components/pixel/PixelCard";
import { PixelBadge } from "@/components/pixel/PixelBadge";
import { PixelButton } from "@/components/pixel/PixelButton";
import {
  PixelInput,
  PixelSelect,
  PixelTextarea,
} from "@/components/pixel/PixelInput";

const DEFAULT_DURATIONS: Record<SubtestCode, number> = {
  PU: 30,
  PPU: 15,
  PBM: 25,
  PK: 20,
  LBI: 42,
  LBE: 20,
  PM: 43,
};

export function ExamPackagesClient({
  packages,
  questionCounts,
}: {
  packages: ExamPackage[];
  questionCounts: Record<string, number>;
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<"diagnostic" | "tryout">("tryout");
  const [accessTier, setAccessTier] = useState<"free" | "trial" | "premium">(
    "trial"
  );
  const [isPublished, setIsPublished] = useState(false);
  const [durations, setDurations] =
    useState<Record<SubtestCode, number>>(DEFAULT_DURATIONS);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function openNew() {
    setEditingId(undefined);
    setTitle("");
    setDescription("");
    setType("tryout");
    setAccessTier("trial");
    setIsPublished(false);
    setDurations(DEFAULT_DURATIONS);
    setErrorMsg(null);
    setModalOpen(true);
  }

  function openEdit(pkg: ExamPackage) {
    setEditingId(pkg.id);
    setTitle(pkg.title);
    setDescription(pkg.description ?? "");
    setType(pkg.type);
    setAccessTier(pkg.access_tier);
    setIsPublished(pkg.is_published);
    setDurations({ ...DEFAULT_DURATIONS, ...pkg.subtest_durations });
    setErrorMsg(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);

    const res = await saveExamPackageAction({
      id: editingId,
      title,
      description,
      type,
      access_tier: accessTier,
      is_published: isPublished,
      subtest_durations: durations,
    });

    if (!res.ok) {
      setErrorMsg(res.error ?? "Gagal menyimpan paket ujian.");
      setSaving(false);
      return;
    }

    setSaving(false);
    setModalOpen(false);
    router.refresh();
  }

  async function handleDelete(pkg: ExamPackage) {
    if (
      !confirm(
        `Hapus paket "${pkg.title}" beserta seluruh soal di dalamnya? Tindakan ini permanen.`
      )
    ) {
      return;
    }
    await deleteExamPackageAction(pkg.id);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <PixelButton type="button" variant="gold" onClick={openNew}>
          <Plus className="h-4 w-4" /> Buat Paket Ujian Baru
        </PixelButton>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {packages.map((pkg) => (
          <PixelCard
            key={pkg.id}
            variant="white"
            thickBorder
            className="flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <PixelBadge variant="navy">{pkg.type.toUpperCase()}</PixelBadge>
                  <PixelBadge variant="cyan">
                    {pkg.access_tier.toUpperCase()}
                  </PixelBadge>
                </div>
                <PixelBadge variant={pkg.is_published ? "green" : "coral"}>
                  {pkg.is_published ? "PUBLISHED" : "DRAFT"}
                </PixelBadge>
              </div>
              <h2 className="font-pixel text-xl font-bold">{pkg.title}</h2>
              <p className="text-sm text-[#102542]/80">
                {pkg.description || "Tanpa deskripsi."}
              </p>
              <p className="font-pixel text-xs font-bold text-[#102542]/75">
                Total Soal: {questionCounts[pkg.id] ?? 0} soal
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link href={`/admin/exams/${pkg.id}`} className="flex-1">
                <PixelButton variant="cyan" size="sm" fullWidth>
                  <BookOpen className="h-4 w-4" /> Kelola Soal
                </PixelButton>
              </Link>
              <PixelButton
                type="button"
                variant="white"
                size="sm"
                onClick={() => openEdit(pkg)}
              >
                <Edit3 className="h-4 w-4" />
              </PixelButton>
              <PixelButton
                type="button"
                variant="coral"
                size="sm"
                onClick={() => handleDelete(pkg)}
              >
                <Trash2 className="h-4 w-4" />
              </PixelButton>
            </div>
          </PixelCard>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#102542]/80 p-3">
          <PixelCard
            variant="white"
            thickBorder
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-pixel text-xl font-bold">
                {editingId ? "Edit Paket Ujian" : "Buat Paket Ujian Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="border-2 border-[#102542] p-1 hover:bg-[#FFE3EA] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="border-2 border-[#102542] bg-[#FF5E7E] p-2.5 text-xs font-bold text-white">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="font-pixel mb-1 block text-sm font-bold">
                  Judul Paket *
                </label>
                <PixelInput
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Tryout UTBK-SNBT Episode #02"
                />
              </div>

              <div>
                <label className="font-pixel mb-1 block text-sm font-bold">
                  Deskripsi
                </label>
                <PixelTextarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="font-pixel mb-1 block text-sm font-bold">
                    Tipe
                  </label>
                  <PixelSelect
                    value={type}
                    onChange={(e) =>
                      setType(e.target.value as "diagnostic" | "tryout")
                    }
                  >
                    <option value="diagnostic">Diagnostik</option>
                    <option value="tryout">Tryout</option>
                  </PixelSelect>
                </div>
                <div>
                  <label className="font-pixel mb-1 block text-sm font-bold">
                    Akses
                  </label>
                  <PixelSelect
                    value={accessTier}
                    onChange={(e) =>
                      setAccessTier(
                        e.target.value as "free" | "trial" | "premium"
                      )
                    }
                  >
                    <option value="free">Gratis</option>
                    <option value="trial">Trial / Premium</option>
                    <option value="premium">Premium Saja</option>
                  </PixelSelect>
                </div>
                <div>
                  <label className="font-pixel mb-1 block text-sm font-bold">
                    Status
                  </label>
                  <PixelSelect
                    value={isPublished ? "published" : "draft"}
                    onChange={(e) =>
                      setIsPublished(e.target.value === "published")
                    }
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </PixelSelect>
                </div>
              </div>

              <div className="border-t-2 border-dashed border-[#102542]/25 pt-3">
                <label className="font-pixel mb-2 block text-sm font-bold">
                  Durasi per Subtes (Menit)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SUBTESTS.map((sub) => (
                    <div key={sub.code}>
                      <span className="font-pixel text-xs font-bold block mb-0.5">
                        {sub.code}
                      </span>
                      <PixelInput
                        type="number"
                        min={1}
                        max={180}
                        value={durations[sub.code] ?? sub.defaultMinutes}
                        onChange={(e) =>
                          setDurations((prev) => ({
                            ...prev,
                            [sub.code]: Number(e.target.value) || 1,
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>

              <PixelButton
                type="submit"
                variant="gold"
                fullWidth
                disabled={saving}
              >
                {saving ? "Menyimpan..." : "Simpan Paket Ujian"}
              </PixelButton>
            </form>
          </PixelCard>
        </div>
      )}
    </div>
  );
}
