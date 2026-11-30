import type { TabRole } from "@/lib/tab-routes";
import { cn } from "@/lib/utils";

export function TabRouteSkeleton({ path, role }: { path: string; role: TabRole }) {
  if (path === "/home") return <HomeSkeleton />;
  if (path === "/browse") return <BrowseSkeleton />;
  if (path === "/map") return <GenericSkeleton title="Campus map" />;
  if (path === "/me") return <GenericSkeleton title="Profile" />;
  if (role === "teacher" && path === "/requests") return <GenericSkeleton title="Requests" />;
  return <GenericSkeleton title="Loading" />;
}

function Shimmer({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-black/[0.06]", className)} aria-hidden />;
}

function HomeSkeleton() {
  return (
    <div className="flex h-full min-h-0 flex-col bg-[#141416] p-5 pt-12">
      <div className="flex justify-between gap-4">
        <Shimmer className="size-11 rounded-full bg-white/10" />
        <Shimmer className="h-8 w-20 rounded-lg bg-white/10" />
      </div>
      <Shimmer className="mt-10 h-4 w-28 rounded-lg bg-white/10" />
      <Shimmer className="mt-2 h-9 w-40 rounded-lg bg-white/10" />
      <Shimmer className="mt-3 h-4 w-full max-w-[280px] rounded-lg bg-white/10" />
      <div className="mt-8 grid grid-cols-2 gap-2.5">
        <Shimmer className="h-24 rounded-[20px] bg-white/10" />
        <Shimmer className="h-24 rounded-[20px] bg-white/10" />
      </div>
      <Shimmer className="mt-auto h-[42vh] rounded-t-[32px] bg-white/15" />
    </div>
  );
}

function BrowseSkeleton() {
  return (
    <div className="flex h-full flex-col bg-[#f5f5f7] p-5 pt-10">
      <Shimmer className="h-8 w-32" />
      <Shimmer className="mt-2 h-4 w-20" />
      <Shimmer className="mt-4 h-10 w-full rounded-full" />
      <div className="mt-4 space-y-3">
        <Shimmer className="h-5 w-24" />
        <Shimmer className="h-[72px] w-full rounded-[20px]" />
        <Shimmer className="h-[72px] w-full rounded-[20px]" />
        <Shimmer className="h-[72px] w-full rounded-[20px]" />
      </div>
    </div>
  );
}

function GenericSkeleton({ title }: { title: string }) {
  return (
    <div className="flex h-full flex-col bg-[#f5f5f7] p-5 pt-10">
      <p className="sr-only">Loading {title}</p>
      <Shimmer className="h-8 w-40" />
      <Shimmer className="mt-6 h-40 w-full rounded-[22px]" />
      <Shimmer className="mt-3 h-28 w-full rounded-[22px]" />
    </div>
  );
}