import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const TONES = {
  neutral: "border-border bg-muted text-muted-foreground",
  brand: "border-transparent bg-[#eef0fb] text-[#4450b3]",
  success: "border-transparent bg-[#e8f5ec] text-[#1a7f37]",
  warning: "border-transparent bg-[#f8f1de] text-[#9a6700]",
  danger: "border-transparent bg-[#fdecec] text-[#c5221f]",
} as const;

export function StatusBadge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: keyof typeof TONES;
}) {
  return (
    <Badge variant="outline" className={cn("rounded-md font-medium capitalize", TONES[tone])}>
      {children}
    </Badge>
  );
}
