import { BrowseScreen } from "@/components/browse/browse-screen";
import { loadBrowseForStudent } from "@/lib/db/browse";
import { requireStudent } from "@/lib/navigation";

export const dynamic = "force-dynamic";

export default async function BrowsePage() {
  const { profile } = await requireStudent();
  const payload = await loadBrowseForStudent(profile);

  if (!payload) {
    return (
      <BrowseEmpty message="Set up your campus and department in onboarding to browse timetables." />
    );
  }

  return <BrowseScreen payload={payload} />;
}

function BrowseEmpty({ message }: { message: string }) {
  return (
    <div className="flex flex-1 items-center justify-center bg-[#f5f5f7] px-6 text-center text-[15px] text-muted">
      {message}
    </div>
  );
}