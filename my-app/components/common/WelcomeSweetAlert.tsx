"use client";

import { useEffect } from "react";
import Swal from "sweetalert2";

const SESSION_KEY = "berani_ptn_welcome_shown";

export function WelcomeSweetAlert() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem(SESSION_KEY) === "1") return;

    sessionStorage.setItem(SESSION_KEY, "1");

    void Swal.fire({
      background: "#F0FAFF",
      color: "#102542",
      backdrop: "rgba(16, 37, 66, 0.82)",
      width: 460,
      padding: "0",
      showCloseButton: true,
      confirmButtonText: "🚀 Mulai Petualangan!",
      buttonsStyling: false,
      html: `
        <div class="text-center overflow-hidden">
          <!-- Retro RPG Top Hero Banner -->
          <div class="relative bg-[#102542] px-5 pt-6 pb-5 border-b-4 border-[#102542]">
            <div class="flex items-center justify-center gap-1.5 mb-3">
              <span class="font-pixel inline-block border-2 border-[#102542] bg-[#00E5FF] px-2.5 py-0.5 text-[11px] font-bold text-[#102542] shadow-[2px_2px_0px_#000]">
                ★ 8-BIT UTBK-SNBT QUEST ★
              </span>
            </div>

            <div class="mx-auto w-24 h-24 border-4 border-[#FFD166] bg-[#7AD7F0] p-1 shadow-[4px_4px_0px_#00E5FF] animate-pixel-float">
              <img
                src="/images/berani-logo.jpg"
                alt="Berani PTN"
                class="w-full h-full object-cover pixelated"
              />
            </div>

            <h2 class="font-pixel mt-4 text-3xl font-bold tracking-wide text-[#FFD166] drop-shadow-[2px_2px_0px_#000]">
              SELAMAT DATANG!
            </h2>
            <p class="mt-1 text-xs font-semibold text-[#B8EEFA]">
              Platform Asesmen, Lock-in Fokus &amp; Komunitas Pejuang PTN
            </p>
          </div>

          <!-- Creator Spotlight Card -->
          <div class="px-5 pt-5 pb-2 space-y-3 bg-pixel-grid">
            <div class="border-2 border-[#102542] bg-[#FFF5D6] p-3.5 shadow-[4px_4px_0px_#102542]">
              <p class="font-pixel text-xs font-bold uppercase tracking-widest text-[#102542]/75">
                ⚡ CREATED BY ⚡
              </p>
              <p class="font-pixel mt-1 text-lg font-bold text-[#102542]">
                created by Adjie, Japa, Rifqi
              </p>

              <div class="mt-3 flex flex-wrap items-center justify-center gap-2">
                <span class="font-pixel border-2 border-[#102542] bg-[#00E5FF] px-3 py-1 text-sm font-bold text-[#102542] shadow-[2px_2px_0px_#102542]">
                  🎮 Adjie
                </span>
                <span class="font-pixel border-2 border-[#102542] bg-[#FFD166] px-3 py-1 text-sm font-bold text-[#102542] shadow-[2px_2px_0px_#102542]">
                  ⚔️ Japa
                </span>
                <span class="font-pixel border-2 border-[#102542] bg-[#06D6A0] px-3 py-1 text-sm font-bold text-[#102542] shadow-[2px_2px_0px_#102542]">
                  🛡️ Rifqi
                </span>
              </div>
            </div>
          </div>
        </div>
      `,
      customClass: {
        popup:
          "!rounded-none !border-4 !border-[#102542] !shadow-[8px_8px_0px_#00E5FF] !overflow-hidden animate-pixel-pop",
        htmlContainer: "!m-0 !p-0",
        actions: "!mt-3 !mb-5 !px-5 !w-full",
        closeButton:
          "!text-[#FFD166] hover:!text-[#00E5FF] !font-pixel !text-2xl !top-2 !right-2 focus:!shadow-none",
        confirmButton:
          "font-pixel w-full border-2 border-[#102542] bg-[#FFD166] px-6 py-3 text-lg font-bold text-[#102542] hover:bg-[#FFC300] active:translate-x-[2px] active:translate-y-[2px] transition-all cursor-pointer animate-pixel-cta",
      },
    });
  }, []);

  return null;
}
