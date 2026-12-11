"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserCheck, UserPlus, ShieldCheck, KeyRound } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { PixelCard } from "@/components/pixel/PixelCard";
import { PixelButton } from "@/components/pixel/PixelButton";
import { PixelBadge } from "@/components/pixel/PixelBadge";
import { PixelInput } from "@/components/pixel/PixelInput";

const DEMO_ACCOUNTS = [
  {
    id: "siswa",
    label: "Demo Siswa (Trial Aktif)",
    email: "siswa.demo@beraniptn.id",
    password: "beraniptn123",
    redirectTo: "/dashboard",
    variant: "cyan" as const,
    icon: UserCheck,
    desc: "Sudah onboarding, Lv 2, Streak 3h",
  },
  {
    id: "baru",
    label: "Demo Siswa Baru (Onboarding)",
    email: "baru.demo@beraniptn.id",
    password: "beraniptn123",
    redirectTo: "/onboarding",
    variant: "green" as const,
    icon: UserPlus,
    desc: "Uji form onboarding + Trial 7 Hari",
  },
  {
    id: "admin",
    label: "Demo Admin Panel",
    email: "admin.demo@beraniptn.id",
    password: "beraniptn123",
    redirectTo: "/admin",
    variant: "navy" as const,
    icon: ShieldCheck,
    desc: "Kelola user, bank soal & settings",
  },
];

export function DemoLoginPanel() {
  const router = useRouter();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function loginWithCredentials(
    id: string,
    targetEmail: string,
    targetPassword: string,
    defaultRedirect: string
  ) {
    if (!isSupabaseConfigured()) {
      setErrorMsg("Supabase belum dikonfigurasi di .env.local.");
      return;
    }

    try {
      setLoadingId(id);
      setErrorMsg(null);
      const supabase = createClient();

      if (isSignUp && id === "manual") {
        const { error: signUpErr } = await supabase.auth.signUp({
          email: targetEmail,
          password: targetPassword,
        });
        if (signUpErr) {
          setErrorMsg(signUpErr.message);
          setLoadingId(null);
          return;
        }
        router.push("/onboarding");
        router.refresh();
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: targetEmail,
        password: targetPassword,
      });

      if (error) {
        setErrorMsg(error.message);
        setLoadingId(null);
        return;
      }

      if (data.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role, onboarding_completed")
          .eq("id", data.user.id)
          .single();

        if (!profile || !profile.onboarding_completed) {
          router.push("/onboarding");
        } else if (defaultRedirect === "/admin" && profile.role === "admin") {
          router.push("/admin");
        } else {
          router.push("/dashboard");
        }
        router.refresh();
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal masuk ke akun demo."
      );
      setLoadingId(null);
    }
  }

  return (
    <PixelCard variant="white" thickBorder className="space-y-3 bg-[#FFFDF7]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <PixelBadge variant="cyan">AKSES CEPAT DEMO</PixelBadge>
          <span className="font-pixel text-sm font-bold text-[#102542]">
            Login Instan Tanpa Google OAuth
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowEmailForm((v) => !v)}
          className="font-pixel text-xs font-bold underline cursor-pointer text-[#102542]"
        >
          {showEmailForm ? "Tutup Form Email" : "Login / Daftar Email"}
        </button>
      </div>

      {errorMsg && (
        <div className="border-2 border-[#102542] bg-[#FF5E7E] px-3 py-2 text-xs font-bold text-white">
          {errorMsg}
        </div>
      )}

      <div className="grid gap-2.5 sm:grid-cols-3">
        {DEMO_ACCOUNTS.map((acc) => {
          const Icon = acc.icon;
          const isBusy = loadingId === acc.id;
          return (
            <button
              key={acc.id}
              type="button"
              disabled={loadingId !== null}
              onClick={() =>
                loginWithCredentials(
                  acc.id,
                  acc.email,
                  acc.password,
                  acc.redirectTo
                )
              }
              className={`border-2 border-[#102542] p-3 text-left shadow-[3px_3px_0px_#102542] active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer disabled:opacity-60 ${
                acc.variant === "cyan"
                  ? "bg-[#D9FBFF] hover:bg-[#00E5FF]"
                  : acc.variant === "green"
                    ? "bg-[#DCFCF2] hover:bg-[#06D6A0]"
                    : "bg-[#102542] text-white hover:bg-[#1A3761]"
              }`}
            >
              <div className="flex items-center gap-2 font-pixel text-sm font-bold">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{isBusy ? "Memuat..." : acc.label}</span>
              </div>
              <p
                className={`mt-1 text-[11px] font-medium ${
                  acc.variant === "navy" ? "text-white/80" : "text-[#102542]/75"
                }`}
              >
                {acc.desc}
              </p>
            </button>
          );
        })}
      </div>

      {showEmailForm && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loginWithCredentials("manual", email, password, "/dashboard");
          }}
          className="border-t-2 border-dashed border-[#102542]/25 pt-3 space-y-2.5"
        >
          <div className="grid gap-2.5 sm:grid-cols-2">
            <PixelInput
              type="email"
              required
              placeholder="Email akun"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <PixelInput
              type="password"
              required
              minLength={6}
              placeholder="Password (min. 6 karakter)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={isSignUp}
                onChange={(e) => setIsSignUp(e.target.checked)}
                className="h-4 w-4 accent-[#102542]"
              />
              <span>Buat akun baru (Sign Up)</span>
            </label>
            <PixelButton
              type="submit"
              variant="gold"
              size="sm"
              disabled={loadingId !== null}
            >
              <KeyRound className="h-4 w-4" />
              {loadingId === "manual"
                ? "Memproses..."
                : isSignUp
                  ? "Daftar & Mulai"
                  : "Masuk dengan Email"}
            </PixelButton>
          </div>
        </form>
      )}
    </PixelCard>
  );
}
