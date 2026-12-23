import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type StatTone = "pink" | "violet" | "sky" | "emerald" | "fuchsia";

const TONES: Record<StatTone, { card: string; icon: string; label: string }> = {
  pink: {
    card: "border-pink-100/80 bg-gradient-to-br from-[#fff1f7] via-white to-[#fde7f1]",
    icon: "bg-pink-500/10 text-pink-500",
    label: "text-pink-700/75",
  },
  violet: {
    card: "border-violet-100/80 bg-gradient-to-br from-[#f4f0ff] via-white to-[#ebe4ff]",
    icon: "bg-violet-500/10 text-violet-600",
    label: "text-violet-700/75",
  },
  sky: {
    card: "border-sky-100/80 bg-gradient-to-br from-[#eff9ff] via-white to-[#e3f3ff]",
    icon: "bg-sky-500/10 text-sky-600",
    label: "text-sky-700/75",
  },
  emerald: {
    card: "border-emerald-100/80 bg-gradient-to-br from-[#ecfdf5] via-white to-[#dcfce7]",
    icon: "bg-emerald-500/10 text-emerald-600",
    label: "text-emerald-700/75",
  },
  fuchsia: {
    card: "border-fuchsia-100/80 bg-gradient-to-br from-[#fdf4ff] via-white to-[#fae8ff]",
    icon: "bg-fuchsia-500/10 text-fuchsia-600",
    label: "text-fuchsia-700/75",
  },
};

interface StatCardProps {
  label: string;
  icon: LucideIcon;
  tone: StatTone;
  value: ReactNode;
  unit?: string;
  hint?: ReactNode;
  className?: string;
}

export function StatCard({ label, icon: Icon, tone, value, unit, hint, className }: StatCardProps) {
  const styles = TONES[tone];
  return (
    <div className={cn("rounded-3xl border p-4 shadow-card sm:p-5", styles.card, className)}>
      <div className="flex items-center justify-between gap-2">
        <p className={cn("text-xs font-semibold sm:text-[13px]", styles.label)}>{label}</p>
        <span className={cn("flex h-8 w-8 items-center justify-center rounded-xl", styles.icon)}>
          <Icon className="h-4 w-4" strokeWidth={2.2} />
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="font-display text-[1.75rem] font-extrabold leading-none tracking-tight text-foreground sm:text-[2rem]">
          {value}
        </span>
        {unit && <span className="text-xs font-medium text-muted-foreground">{unit}</span>}
      </div>
      {hint && <div className="mt-2.5 text-[11px] leading-relaxed text-muted-foreground sm:text-xs">{hint}</div>}
    </div>
  );
}
