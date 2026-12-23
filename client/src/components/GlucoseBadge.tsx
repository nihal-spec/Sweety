import { getGlucoseStatus, type GlucoseStatusTone } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Badge } from "./ui/badge";

const TONE_STYLES: Record<GlucoseStatusTone, { badge: "sky" | "success" | "danger"; dot: string }> = {
  low: { badge: "sky", dot: "bg-sky-500" },
  "in-range": { badge: "success", dot: "bg-emerald-500" },
  high: { badge: "danger", dot: "bg-rose-500" },
};

export function GlucoseBadge({ value, className }: { value: number; className?: string }) {
  const status = getGlucoseStatus(value);
  const styles = TONE_STYLES[status.tone];
  return (
    <Badge variant={styles.badge} className={cn("gap-1.5 whitespace-nowrap", className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", styles.dot)} aria-hidden="true" />
      {status.label}
    </Badge>
  );
}
