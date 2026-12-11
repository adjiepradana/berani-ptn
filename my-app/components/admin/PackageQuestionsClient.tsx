"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Upload,
  Edit3,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  FileJson,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { SUBTESTS } from "@/lib/constants";
import type {
  ExamPackage,
  OptionKey,
  Question,
  QuestionDifficulty,
  QuestionOption,
  SubtestCode,
} from "@/lib/types";
import {
  saveQuestionAction,
  toggleQuestionVerifiedAction,
  deleteQuestionAction,
  bulkImportQuestionsAction,
  type BulkQuestionItem,
} from "@/app/admin/actions";
import { PixelCard } from "@/components/pixel/PixelCard";
import { PixelBadge } from "@/components/pixel/PixelBadge";
import { PixelButton } from "@/components/pixel/PixelButton";
import {
  PixelInput,
  PixelSelect,
  PixelTextarea,
} from "@/components/pixel/PixelInput";
import { MathText } from "@/components/pixel/MathText";

export type QuestionWithAnswer = Question & {
  correct_option: OptionKey;
  explanation_text: string;
};

const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D", "E"];

function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && next === "\n") i++;
      row.push(cell.trim());
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c !== "")) rows.push(row);
  }
  return rows;
}

const SAMPLE_JSON_TEMPLATE = JSON.stringify(
  [
    {
      subtest: "PK",
      topic: "Fungsi Kuadrat",
      difficulty: "Sedang",
      question_text: "Jika $f(x) = x^2 - 4x + 7$, maka nilai minimum $f(x)$ adalah...",
      options: [
        { key: "A", text: "1" },
        { key: "B", text: "2" },
        { key: "C", text: "3" },
        { key: "D", text: "4" },
        { key: "E", text: "5" },
      ],
      correct_option: "C",
      explanation_text: "$f(x) = (x - 2)^2 + 3$, sehingga nilai minimum adalah $3$.",
      weight: 1.2,
      is_verified: true,
    },
  ],
  null,
  2
);

export function PackageQuestionsClient({
  examPackage,
  questions,
}: {
  examPackage: ExamPackage;
  questions: QuestionWithAnswer[];
}) {
  const router = useRouter();

  // Add / Edit modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [orderIndex, setOrderIndex] = useState(1);
  const [subtest, setSubtest] = useState<SubtestCode>("PU");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>("Sedang");
  const [weight, setWeight] = useState("1.0");
  const [questionText, setQuestionText] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [options, setOptions] = useState<QuestionOption[]>(
    OPTION_KEYS.map((k) => ({ key: k, text: "" }))
  );
  const [correctOption, setCorrectOption] = useState<OptionKey>("A");
  const [explanationText, setExplanationText] = useState("");
  const [isVerified, setIsVerified] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  // Bulk import modal state
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState(SAMPLE_JSON_TEMPLATE);
  const [bulkFormat, setBulkFormat] = useState<"json" | "csv">("json");

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function openNewQuestion() {
    setEditingId(undefined);
    setOrderIndex(questions.length + 1);
    setSubtest("PU");
    setTopic("");
    setDifficulty("Sedang");
    setWeight("1.0");
    setQuestionText("");
    setImageUrl("");
    setOptions(OPTION_KEYS.map((k) => ({ key: k, text: "" })));
    setCorrectOption("A");
    setExplanationText("");
    setIsVerified(false);
    setErrorMsg(null);
    setEditorOpen(true);
  }

  function openEditQuestion(q: QuestionWithAnswer) {
    setEditingId(q.id);
    setOrderIndex(q.order_index);
    setSubtest(q.subtest);
    setTopic(q.topic);
    setDifficulty(q.difficulty);
    setWeight(String(q.weight));
    setQuestionText(q.question_text);
    setImageUrl(q.image_url ?? "");
    setOptions(
      OPTION_KEYS.map((k) => ({
        key: k,
        text: q.options.find((o) => o.key === k)?.text ?? "",
      }))
    );
    setCorrectOption(q.correct_option || "A");
    setExplanationText(q.explanation_text ?? "");
    setIsVerified(q.is_verified);
    setErrorMsg(null);
    setEditorOpen(true);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    setErrorMsg(null);

    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() || "png";
      const filePath = `${examPackage.id}/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from("question-images")
        .upload(filePath, file, { upsert: true });

      if (upErr) {
        setErrorMsg(`Gagal upload gambar: ${upErr.message}`);
        setUploadingImg(false);
        return;
      }

      const { data } = supabase.storage
        .from("question-images")
        .getPublicUrl(filePath);

      setImageUrl(data.publicUrl);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal mengunggah gambar."
      );
    } finally {
      setUploadingImg(false);
    }
  }

  async function handleSaveQuestion(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);

    const res = await saveQuestionAction({
      id: editingId,
      package_id: examPackage.id,
      order_index: orderIndex,
      subtest,
      topic,
      difficulty,
      question_text: questionText,
      image_url: imageUrl || null,
      options,
      weight: Number(weight) || 1,
      is_verified: isVerified,
      correct_option: correctOption,
      explanation_text: explanationText,
    });

    if (!res.ok) {
      setErrorMsg(res.error ?? "Gagal menyimpan soal.");
      setSaving(false);
      return;
    }

    setSaving(false);
    setEditorOpen(false);
    router.refresh();
  }

  async function handleBulkImport() {
    setSaving(true);
    setErrorMsg(null);

    try {
      let items: BulkQuestionItem[] = [];

      if (bulkFormat === "json") {
        const parsed = JSON.parse(bulkText);
        if (!Array.isArray(parsed)) {
          throw new Error("JSON harus berupa array objek soal.");
        }
        items = parsed.map((raw) => {
          const opts: QuestionOption[] = Array.isArray(raw.options)
            ? raw.options
            : OPTION_KEYS.map((k) => ({
                key: k,
                text: String(raw[`option_${k.toLowerCase()}`] ?? ""),
              }));
          return {
            subtest: (raw.subtest || "PU") as SubtestCode,
            topic: String(raw.topic || "Umum"),
            difficulty: (raw.difficulty || "Sedang") as QuestionDifficulty,
            question_text: String(raw.question_text || ""),
            image_url: raw.image_url ? String(raw.image_url) : null,
            options: opts,
            correct_option: (raw.correct_option || "A") as OptionKey,
            explanation_text: String(raw.explanation_text || ""),
            weight: Number(raw.weight) || 1,
            is_verified: Boolean(raw.is_verified),
          };
        });
      } else {
        const rows = parseCsvRows(bulkText);
        if (rows.length < 2) {
          throw new Error("CSV harus memiliki header dan minimal 1 baris soal.");
        }
        const headers = rows[0].map((h) => h.toLowerCase().trim());
        const idxOf = (name: string) => headers.indexOf(name);

        items = rows.slice(1).map((cols) => {
          const get = (name: string) => {
            const idx = idxOf(name);
            return idx >= 0 ? cols[idx] ?? "" : "";
          };
          return {
            subtest: (get("subtest") || "PU") as SubtestCode,
            topic: get("topic") || "Umum",
            difficulty: (get("difficulty") || "Sedang") as QuestionDifficulty,
            question_text: get("question_text"),
            image_url: get("image_url") || null,
            options: [
              { key: "A", text: get("option_a") },
              { key: "B", text: get("option_b") },
              { key: "C", text: get("option_c") },
              { key: "D", text: get("option_d") },
              { key: "E", text: get("option_e") },
            ],
            correct_option: (get("correct_option") || "A").toUpperCase() as OptionKey,
            explanation_text: get("explanation_text"),
            weight: Number(get("weight")) || 1,
            is_verified: get("is_verified").toLowerCase() === "true",
          };
        });
      }

      const res = await bulkImportQuestionsAction(examPackage.id, items);
      if (!res.ok) {
        setErrorMsg(res.error ?? "Gagal bulk import.");
        setSaving(false);
        return;
      }

      setSaving(false);
      setBulkOpen(false);
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Format impor tidak valid.");
      setSaving(false);
    }
  }

  function handleBulkFileRead(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.name.toLowerCase().endsWith(".csv")) {
      setBulkFormat("csv");
    } else {
      setBulkFormat("json");
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setBulkText(reader.result);
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <PixelBadge variant="cyan">{questions.length} SOAL</PixelBadge>
          <PixelBadge variant="green">
            {questions.filter((q) => q.is_verified).length} TERVERIFIKASI
          </PixelBadge>
        </div>

        <div className="flex flex-wrap gap-2">
          <PixelButton
            type="button"
            variant="cyan"
            size="sm"
            onClick={() => {
              setErrorMsg(null);
              setBulkOpen(true);
            }}
          >
            <FileJson className="h-4 w-4" /> Bulk Import JSON/CSV
          </PixelButton>
          <PixelButton
            type="button"
            variant="gold"
            size="sm"
            onClick={openNewQuestion}
          >
            <Plus className="h-4 w-4" /> Tambah Soal
          </PixelButton>
        </div>
      </div>

      {/* Questions List */}
      {questions.length === 0 ? (
        <PixelCard variant="white" thickBorder className="text-center py-8">
          <p className="text-sm text-[#102542]/75">
            Belum ada soal di paket ini. Klik &quot;Tambah Soal&quot; atau gunakan
            &quot;Bulk Import JSON/CSV&quot;.
          </p>
        </PixelCard>
      ) : (
        <div className="space-y-3">
          {questions.map((q) => (
            <PixelCard key={q.id} variant="white" thickBorder className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <PixelBadge variant="navy">#{q.order_index}</PixelBadge>
                  <PixelBadge variant="cyan">{q.subtest}</PixelBadge>
                  <PixelBadge variant="white">{q.difficulty}</PixelBadge>
                  <span className="text-xs font-bold text-[#102542]/75">
                    {q.topic}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await toggleQuestionVerifiedAction(
                        q.id,
                        examPackage.id,
                        !q.is_verified
                      );
                      router.refresh();
                    }}
                    className={`font-pixel inline-flex items-center gap-1 border-2 border-[#102542] px-2.5 py-1 text-xs font-bold cursor-pointer ${
                      q.is_verified
                        ? "bg-[#06D6A0] text-[#102542]"
                        : "bg-[#FFF5D6] text-[#102542]"
                    }`}
                  >
                    {q.is_verified ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Terverifikasi
                      </>
                    ) : (
                      <>
                        <AlertCircle className="h-3.5 w-3.5" /> Belum Verif
                      </>
                    )}
                  </button>
                  <PixelButton
                    type="button"
                    variant="white"
                    size="sm"
                    onClick={() => openEditQuestion(q)}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </PixelButton>
                  <PixelButton
                    type="button"
                    variant="coral"
                    size="sm"
                    onClick={async () => {
                      if (confirm("Hapus soal ini?")) {
                        await deleteQuestionAction(q.id, examPackage.id);
                        router.refresh();
                      }
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </PixelButton>
                </div>
              </div>

              <div className="text-sm">
                <MathText text={q.question_text} />
              </div>

              <div className="text-xs font-bold text-[#049A73]">
                Kunci: {q.correct_option} • Bobot: {q.weight}
              </div>
            </PixelCard>
          ))}
        </div>
      )}

      {/* Question Editor Modal with KaTeX Live Preview */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#102542]/80 p-3">
          <PixelCard
            variant="white"
            thickBorder
            className="w-full max-w-3xl max-h-[92vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-pixel text-xl font-bold">
                {editingId ? "Edit Butir Soal" : "Tambah Butir Soal"}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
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

            <form onSubmit={handleSaveQuestion} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="font-pixel mb-1 block text-xs font-bold">
                    No. Urut
                  </label>
                  <PixelInput
                    type="number"
                    min={1}
                    value={orderIndex}
                    onChange={(e) => setOrderIndex(Number(e.target.value) || 1)}
                  />
                </div>
                <div>
                  <label className="font-pixel mb-1 block text-xs font-bold">
                    Subtes
                  </label>
                  <PixelSelect
                    value={subtest}
                    onChange={(e) => setSubtest(e.target.value as SubtestCode)}
                  >
                    {SUBTESTS.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.code} — {s.shortName}
                      </option>
                    ))}
                  </PixelSelect>
                </div>
                <div>
                  <label className="font-pixel mb-1 block text-xs font-bold">
                    Kesulitan
                  </label>
                  <PixelSelect
                    value={difficulty}
                    onChange={(e) =>
                      setDifficulty(e.target.value as QuestionDifficulty)
                    }
                  >
                    <option value="Mudah">Mudah</option>
                    <option value="Sedang">Sedang</option>
                    <option value="Sulit">Sulit</option>
                  </PixelSelect>
                </div>
                <div>
                  <label className="font-pixel mb-1 block text-xs font-bold">
                    Bobot Skor
                  </label>
                  <PixelInput
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="font-pixel mb-1 block text-xs font-bold">
                  Topik Materi *
                </label>
                <PixelInput
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Contoh: Silogisme & Logika Deduktif"
                />
              </div>

              {/* Question Text + Live KaTeX Preview */}
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="font-pixel mb-1 block text-xs font-bold">
                    Teks Soal (Gunakan $...$ untuk rumus KaTeX) *
                  </label>
                  <PixelTextarea
                    required
                    rows={5}
                    value={questionText}
                    onChange={(e) => setQuestionText(e.target.value)}
                  />
                </div>
                <div>
                  <label className="font-pixel mb-1 block text-xs font-bold">
                    Live Preview KaTeX
                  </label>
                  <div className="min-h-[122px] border-2 border-[#102542] bg-[#F7FCFF] p-3 text-sm">
                    {questionText ? (
                      <MathText text={questionText} />
                    ) : (
                      <span className="text-[#102542]/45">
                        Preview rumus akan muncul di sini...
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Image Upload */}
              <div className="border-2 border-[#102542] bg-[#E6F7FD] p-3 space-y-2">
                <label className="font-pixel block text-xs font-bold">
                  Gambar Soal (Opsional — Supabase Storage)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="font-pixel inline-flex items-center gap-1.5 border-2 border-[#102542] bg-white px-3 py-1.5 text-xs font-bold cursor-pointer hover:bg-[#FFD166]">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingImg ? "Mengunggah..." : "Upload Gambar"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                  </label>
                  <PixelInput
                    placeholder="Atau tempel URL gambar..."
                    className="flex-1"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                  />
                </div>
                {imageUrl && (
                  <img
                    src={imageUrl}
                    alt="Preview"
                    className="max-h-36 border-2 border-[#102542] object-contain"
                  />
                )}
              </div>

              {/* Options A-E */}
              <div className="space-y-2">
                <label className="font-pixel block text-xs font-bold">
                  Opsi Jawaban (A–E)
                </label>
                {options.map((opt, idx) => (
                  <div key={opt.key} className="flex items-center gap-2">
                    <span className="font-pixel flex h-9 w-9 shrink-0 items-center justify-center border-2 border-[#102542] bg-[#FFD166] font-bold">
                      {opt.key}
                    </span>
                    <PixelInput
                      required
                      value={opt.text}
                      onChange={(e) => {
                        const val = e.target.value;
                        setOptions((prev) =>
                          prev.map((o, i) =>
                            i === idx ? { ...o, text: val } : o
                          )
                        );
                      }}
                    />
                  </div>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-pixel mb-1 block text-xs font-bold">
                    Kunci Jawaban
                  </label>
                  <PixelSelect
                    value={correctOption}
                    onChange={(e) =>
                      setCorrectOption(e.target.value as OptionKey)
                    }
                  >
                    {OPTION_KEYS.map((k) => (
                      <option key={k} value={k}>
                        Opsi {k}
                      </option>
                    ))}
                  </PixelSelect>
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 border-2 border-[#102542] bg-[#DCFCF2] px-3 py-2.5 w-full cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isVerified}
                      onChange={(e) => setIsVerified(e.target.checked)}
                      className="h-4 w-4 accent-[#102542]"
                    />
                    <span className="font-pixel text-sm font-bold">
                      Tandai Terverifikasi (Tampil ke Siswa)
                    </span>
                  </label>
                </div>
              </div>

              <div>
                <label className="font-pixel mb-1 block text-xs font-bold">
                  Pembahasan (Mendukung KaTeX)
                </label>
                <PixelTextarea
                  rows={3}
                  value={explanationText}
                  onChange={(e) => setExplanationText(e.target.value)}
                />
              </div>

              <PixelButton
                type="submit"
                variant="green"
                fullWidth
                disabled={saving}
              >
                {saving ? "Menyimpan Soal..." : "Simpan Soal & Kunci Jawaban"}
              </PixelButton>
            </form>
          </PixelCard>
        </div>
      )}

      {/* Bulk Import JSON/CSV Modal */}
      {bulkOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#102542]/80 p-3">
          <PixelCard
            variant="white"
            thickBorder
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-pixel text-xl font-bold">
                Bulk Import Soal (JSON / CSV)
              </h2>
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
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

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setBulkFormat("json")}
                  className={`font-pixel border-2 border-[#102542] px-3 py-1 text-xs font-bold cursor-pointer ${
                    bulkFormat === "json" ? "bg-[#FFD166]" : "bg-white"
                  }`}
                >
                  Format JSON
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBulkFormat("csv");
                    setBulkText(
                      "subtest,topic,difficulty,question_text,option_a,option_b,option_c,option_d,option_e,correct_option,explanation_text,weight,is_verified\nPK,Aljabar,Mudah,\"Jika $2x + 3 = 11$, nilai $x$ adalah...\",2,3,4,5,6,C,\"$2x = 8 \\Rightarrow x = 4$\",1.0,true"
                    );
                  }}
                  className={`font-pixel border-2 border-[#102542] px-3 py-1 text-xs font-bold cursor-pointer ${
                    bulkFormat === "csv" ? "bg-[#FFD166]" : "bg-white"
                  }`}
                >
                  Format CSV
                </button>
              </div>

              <label className="font-pixel inline-flex items-center gap-1.5 border-2 border-[#102542] bg-[#00E5FF] px-3 py-1 text-xs font-bold cursor-pointer">
                <Upload className="h-3.5 w-3.5" /> Pilih File .json/.csv
                <input
                  type="file"
                  accept=".json,.csv"
                  className="hidden"
                  onChange={handleBulkFileRead}
                />
              </label>
            </div>

            <PixelTextarea
              rows={12}
              className="font-mono text-xs"
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
            />

            <PixelButton
              type="button"
              variant="green"
              fullWidth
              disabled={saving}
              onClick={handleBulkImport}
            >
              {saving ? "Mengimpor Soal..." : "Impor Semua Soal Sekarang"}
            </PixelButton>
          </PixelCard>
        </div>
      )}
    </div>
  );
}
