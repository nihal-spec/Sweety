import { Coffee, MoonStar, Sunrise, UtensilsCrossed } from "lucide-react";
import type { TimeSlot } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICONS = {
  MORNING: Sunrise,
  AFTER_BREAKFAST: Coffee,
  AFTER_LUNCH: UtensilsCrossed,
  AFTER_DINNER: MoonStar,
} as const;

export function SlotIcon({ slot, className }: { slot: TimeSlot; className?: string }) {
  const Icon = ICONS[slot];
  return <Icon className={cn("h-[18px] w-[18px]", className)} strokeWidth={2} aria-hidden="true" />;
}
