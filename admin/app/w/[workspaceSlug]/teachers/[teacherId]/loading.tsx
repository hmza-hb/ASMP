import { Skeleton } from "@/components/ui/skeleton";

export default function TeacherProfileLoading() {
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-6 py-4">
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-5 w-48 max-w-full" />
          <Skeleton className="h-4 w-56 max-w-full" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-8 w-16" />
        </div>
      </div>

      <div className="border-b border-border bg-muted/20 px-6 py-4">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="mt-2 h-3 w-full max-w-md" />
        <Skeleton className="mt-4 h-8 w-32" />
      </div>

      <div className="grid gap-0 lg:grid-cols-2">
        <SectionSkeleton rows={5} />
        <SectionSkeleton rows={4} borderedRight={false} />
        <SectionSkeleton rows={3} />
        <SectionSkeleton rows={3} borderedRight={false} />
      </div>
    </div>
  );
}

function SectionSkeleton({
  rows,
  borderedRight = true,
}: {
  rows: number;
  borderedRight?: boolean;
}) {
  return (
    <section
      className={["border-b border-border", borderedRight ? "lg:border-r" : ""].join(" ")}
    >
      <Skeleton className="mx-6 my-3 h-4 w-24" />
      <ul className="space-y-0 border-t border-border">
        {Array.from({ length: rows }).map((_, index) => (
          <li
            key={index}
            className="flex items-center justify-between border-b border-border px-6 py-2.5 last:border-b-0"
          >
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3.5 w-32" />
          </li>
        ))}
      </ul>
    </section>
  );
}