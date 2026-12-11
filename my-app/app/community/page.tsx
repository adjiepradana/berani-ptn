import {
  Users,
  MessageSquare,
  CalendarDays,
  ShieldAlert,
  ExternalLink,
} from "lucide-react";
import { requireStudentProfile, getGlobalSettings } from "@/lib/auth";
import { StudentShell } from "@/components/layout/StudentShell";
import { PixelCard } from "@/components/pixel/PixelCard";
import { PixelBadge } from "@/components/pixel/PixelBadge";
import { PixelButton } from "@/components/pixel/PixelButton";

export const metadata = {
  title: "Komunitas Pejuang PTN",
};

const COMMUNITY_RULES = [
  "Saling mendukung & menjaga semangat sesama pejuang PTN dari seluruh Indonesia.",
  "Dilarang keras menyebarkan soal bajakan/berhak cipta dari bimbel atau penerbit lain.",
  "Dilarang melakukan spam, promosi produk tanpa izin, atau perundungan (bullying).",
  "Gunakan channel/grup sesuai topik subtes agar diskusi tetap rapi dan nyaman.",
  "Hormati privasi teman: jangan membagikan data pribadi atau kontak anggota lain.",
];

export default async function CommunityPage() {
  const profile = await requireStudentProfile();
  const settings = await getGlobalSettings();

  return (
    <StudentShell profile={profile}>
      <div className="space-y-6">
        <div>
          <PixelBadge variant="green">AKUNTABILITAS BELAJAR</PixelBadge>
          <h1 className="font-pixel mt-2 text-2xl sm:text-3xl font-bold text-[#102542]">
            Markas Komunitas Berani PTN
          </h1>
          <p className="text-sm text-[#102542]/80">
            Temukan teman seperjuangan lintas sekolah, ikuti Lock-in Bareng,
            dan diskusikan soal sulit bersama.
          </p>
        </div>

        {/* Invite Cards */}
        <div className="grid gap-4 md:grid-cols-2">
          <PixelCard variant="navy" thickBorder className="text-white space-y-3">
            <div className="flex items-center justify-between">
              <PixelBadge variant="cyan">SERVER DISCORD</PixelBadge>
              <Users className="h-6 w-6 text-[#00E5FF]" />
            </div>
            <h2 className="font-pixel text-2xl font-bold">
              Discord Study Hall
            </h2>
            <p className="text-sm text-white/80">
              Ruang suara fokus (study with me), forum tanya-jawab per subtes
              SNBT, dan update pengumuman tryout resmi.
            </p>
            <a
              href={settings.discord_invite_url}
              target="_blank"
              rel="noopener noreferrer"
              className="block pt-1"
            >
              <PixelButton variant="cyan" fullWidth>
                Gabung Discord Resmi <ExternalLink className="h-4 w-4" />
              </PixelButton>
            </a>
          </PixelCard>

          <PixelCard variant="green" thickBorder className="space-y-3">
            <div className="flex items-center justify-between">
              <PixelBadge variant="navy">GRUP WHATSAPP / TELEGRAM</PixelBadge>
              <MessageSquare className="h-6 w-6 text-[#102542]" />
            </div>
            <h2 className="font-pixel text-2xl font-bold">
              Grup Pejuang Harian
            </h2>
            <p className="text-sm text-[#102542]/85">
              Pengingat jadwal Lock-in Bareng, info jadwal pendaftaran SNBP/SNBT,
              serta check-in target belajar harian.
            </p>
            <a
              href={settings.whatsapp_group_url}
              target="_blank"
              rel="noopener noreferrer"
              className="block pt-1"
            >
              <PixelButton variant="gold" fullWidth>
                Gabung Grup WA / Telegram <ExternalLink className="h-4 w-4" />
              </PixelButton>
            </a>
          </PixelCard>
        </div>

        {/* Lock-in Bareng Schedule */}
        <PixelCard variant="white" thickBorder className="space-y-4">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-[#102542]" />
            <h2 className="font-pixel text-xl font-bold">
              Papan Jadwal Sesi Lock-in Bareng
            </h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {settings.lockin_schedule.map((item, idx) => (
              <div
                key={`${item.day}-${idx}`}
                className="border-2 border-[#102542] bg-[#FFF5D6] p-3.5 space-y-1 shadow-[2px_2px_0px_#102542]"
              >
                <PixelBadge variant="navy">{item.day}</PixelBadge>
                <p className="font-pixel text-lg font-bold pt-1">
                  {item.title}
                </p>
                <p className="text-xs font-bold text-[#102542]/80">
                  ⏰ {item.time}
                </p>
              </div>
            ))}
          </div>
        </PixelCard>

        {/* Community Guidelines */}
        <PixelCard variant="sky" thickBorder className="space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#102542]" />
            <h2 className="font-pixel text-xl font-bold">
              Aturan Perilaku Komunitas
            </h2>
          </div>
          <ul className="space-y-2 text-sm text-[#102542]/90 list-disc pl-5">
            {COMMUNITY_RULES.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </PixelCard>
      </div>
    </StudentShell>
  );
}
