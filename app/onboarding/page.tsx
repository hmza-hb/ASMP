import { SetupScreen } from "@/components/app/setup-screen";
import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export default function OnboardingPage() {
  if (!isSupabaseConfigured()) {
    return <SetupScreen />;
  }

  return <OnboardingWizard />;
}