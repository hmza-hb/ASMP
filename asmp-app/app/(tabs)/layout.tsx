import { PhoneFrame } from "@/components/app/phone-frame";
import { TabsChrome } from "@/components/tabs-chrome";
import { requireSession } from "@/lib/navigation";

export const dynamic = "force-dynamic";

export default async function TabsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();
  return (
    <PhoneFrame innerClassName="relative flex h-full max-h-full w-full min-h-0 flex-col overflow-hidden">
      <TabsChrome role={session.role}>{children}</TabsChrome>
    </PhoneFrame>
  );
}