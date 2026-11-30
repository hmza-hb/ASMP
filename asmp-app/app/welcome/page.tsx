import { redirect } from "next/navigation";
import { PhoneFrame } from "@/components/app/phone-frame";
import { WelcomeView } from "@/components/welcome-view";
import { getAppSession } from "@/lib/session/app-session";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export default async function WelcomePage() {
  if (isSupabaseConfigured()) {
    const session = await getAppSession();
    if (session) redirect("/");
  }
  return (
    <PhoneFrame innerClassName="overflow-hidden">
      <WelcomeView />
    </PhoneFrame>
  );
}
