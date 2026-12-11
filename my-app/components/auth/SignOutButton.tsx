"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      title="Keluar"
      className="font-pixel inline-flex items-center gap-1.5 border-2 border-[#102542] bg-white px-2.5 py-1.5 text-xs font-bold text-[#102542] shadow-[2px_2px_0px_#102542] hover:bg-[#FFE3EA] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
    >
      <LogOut className="h-3.5 w-3.5" />
      {!compact && <span>Keluar</span>}
    </button>
  );
}
