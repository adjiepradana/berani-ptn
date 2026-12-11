import { redirect } from "next/navigation";
import { getOptionalUserAndProfile } from "@/lib/auth";
import { OnboardingForm } from "@/components/onboarding/OnboardingForm";

export const metadata = {
  title: "Onboarding Pejuang PTN",
};

export default async function OnboardingPage() {
  const { configured, userId, profile } = await getOptionalUserAndProfile();

  if (!configured || !userId) {
    redirect("/?auth=required");
  }

  if (profile?.onboarding_completed) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-pixel-sky bg-pixel-grid px-4 py-8">
      <div className="mx-auto max-w-2xl">
        <OnboardingForm profile={profile} />
      </div>
    </div>
  );
}
