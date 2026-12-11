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
      title: "Berani PTN",
      html: '<p class="font-pixel text-lg font-bold text-[#102542]">created by Adjie, Japa, Rifqi</p>',
      imageUrl: "/images/berani-logo.jpg",
      imageWidth: 96,
      imageHeight: 96,
      imageAlt: "Logo Berani PTN",
      confirmButtonText: "Mulai Petualangan!",
      background: "#E6F7FD",
      color: "#102542",
      buttonsStyling: false,
      customClass: {
        popup:
          "!rounded-none !border-4 !border-[#102542] !shadow-[6px_6px_0px_#102542] !p-6",
        title: "!font-pixel !text-2xl !font-bold !text-[#102542]",
        image:
          "!border-2 !border-[#102542] !shadow-[3px_3px_0px_#102542] !object-cover pixelated",
        confirmButton:
          "font-pixel border-2 border-[#102542] bg-[#FFD166] px-5 py-2.5 text-base font-bold text-[#102542] shadow-[4px_4px_0px_#102542] hover:bg-[#FFC300] cursor-pointer",
      },
    });
  }, []);

  return null;
}
