import type { Metadata, Viewport } from "next";
import { Pixelify_Sans, Plus_Jakarta_Sans } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import { SerwistProvider } from "@/components/pwa/SerwistProvider";
import { WelcomeSweetAlert } from "@/components/common/WelcomeSweetAlert";

const pixelifySans = Pixelify_Sans({
  variable: "--font-pixelify-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: {
    default: "Berani PTN — Petualangan Menuju PTN",
    template: "%s | Berani PTN",
  },
  description:
    "Platform PWA asesmen UTBK-SNBT, timer Lock-in fokus, dan komunitas persiapan PTN bergaya 8-bit retro RPG.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Berani PTN",
  },
  icons: {
    icon: "/icons/icon-192x192.png",
    apple: "/icons/icon-192x192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#102542",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${pixelifySans.variable} ${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-pixel-sky text-[#102542]">
        <SerwistProvider>
          <WelcomeSweetAlert />
          {children}
        </SerwistProvider>
      </body>
    </html>
  );
}
