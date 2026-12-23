import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
  tone?: "pink" | "violet";
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  tone = "violet",
}: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-4 py-10 text-center sm:py-12", className)}>
      <div
        className={cn(
          "relative mb-5 flex h-16 w-16 items-center justify-center rounded-[1.4rem]",
          tone === "pink"
            ? "bg-gradient-to-br from-pink-100 to-rose-50 text-pink-500"
            : "bg-gradient-to-br from-violet-100 to-fuchsia-50 text-violet-500",
        )}
      >
        <div className="absolute inset-0 -z-10 rounded-[1.4rem] bg-current opacity-10 blur-xl" aria-hidden="true" />
        <Icon className="h-7 w-7" strokeWidth={1.9} />
      </div>
      <h3 className="font-display text-lg font-bold text-foreground">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
