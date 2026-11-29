import Link from "next/link";
import { NumlMark } from "@/components/app/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3">
      <NumlMark />
      <h1 className="text-lg font-medium">Page not found.</h1>
      <p className="text-[13px] text-muted-foreground">This route is not part of the admin workspace.</p>
      <Button asChild size="sm">
        <Link href="/">Back to workspace</Link>
      </Button>
    </div>
  );
}
