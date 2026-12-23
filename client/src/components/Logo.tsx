import { HeartPulse } from "lucide-react";
import { cn } from "@/lib/utils";

interface LogoProps {
  variant?: "light" | "dark";
  compact?: boolean;
  className?: string;
}

export function BrandIcon({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 via-fuchsia-500 to-violet-500 text-white shadow-[0_10px_24px_-10px_rgba(217,70,239,0.8)]",
        className,
      )}
    >
      <HeartPulse className="h-[22px] w-[22px]" strokeWidth={2.3} />
    </span>
  );
}

export function Logo({ variant = "light", compact = false, className }: LogoProps) {
  const dark = variant === "dark";
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <BrandIcon className={dark ? "bg-white/15 shadow-none ring-1 ring-white/20 backdrop-blur-md" : undefined} />
      <div className="min-w-0">
        <p
          className={cn(
            "font-display text-[1.35rem] font-extrabold leading-none tracking-tight",
            dark ? "text-white" : "text-foreground",
          )}
        >
          Sweety
        </p>
        {!compact && (
          <p
            className={cn(
              "mt-1 text-[10px] font-semibold uppercase tracking-[0.22em]",
              dark ? "text-white/50" : "text-muted-foreground/80",
            )}
          >
            Glucose tracker
          </p>
        )}
      </div>
    </div>
  );
}
