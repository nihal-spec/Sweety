import type { TimeSlot } from "./types";

export const TIME_SLOTS: TimeSlot[] = [
  "MORNING",
  "AFTER_BREAKFAST",
  "AFTER_LUNCH",
  "AFTER_DINNER",
];

export interface SlotMeta {
  label: string;
  shortLabel: string;
  hint: string;
  time: string;
}

export const SLOT_META: Record<TimeSlot, SlotMeta> = {
  MORNING: {
    label: "Morning (fasting)",
    shortLabel: "Morning",
    hint: "Before breakfast",
    time: "7:00 AM",
  },
  AFTER_BREAKFAST: {
    label: "After breakfast",
    shortLabel: "Breakfast",
    hint: "After your first meal",
    time: "9:00 AM",
  },
  AFTER_LUNCH: {
    label: "After lunch",
    shortLabel: "Lunch",
    hint: "After your midday meal",
    time: "2:00 PM",
  },
  AFTER_DINNER: {
    label: "After dinner",
    shortLabel: "Dinner",
    hint: "After your evening meal",
    time: "9:00 PM",
  },
};

/**
 * General context range used for colour labels in the UI (70–180 mg/dL).
 * It is not medical advice; people should follow their clinician's targets.
 */
export const TARGET_MIN = 70;
export const TARGET_MAX = 180;

export type GlucoseStatusTone = "low" | "in-range" | "high";

export function getGlucoseStatus(value: number): { label: string; tone: GlucoseStatusTone } {
  if (value < TARGET_MIN) return { label: "Low", tone: "low" };
  if (value > TARGET_MAX) return { label: "High", tone: "high" };
  return { label: "In range", tone: "in-range" };
}

export const DEMO_EMAIL = "demo@sweety.app";
export const DEMO_PASSWORD = "Sweety123!";
