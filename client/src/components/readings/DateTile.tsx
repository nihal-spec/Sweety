import { parseDateOnly } from "@/lib/dates";

const MONTH_SHORT = new Intl.DateTimeFormat("en-US", { month: "short" });

/** Small calendar-style tile that avoids timezone shifts for date-only values. */
export function DateTile({ date }: { date: string }) {
  const value = parseDateOnly(date);
  return (
    <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
      <span className="text-[9px] font-bold uppercase leading-none tracking-wider">
        {MONTH_SHORT.format(value)}
      </span>
      <span className="mt-0.5 font-display text-base font-extrabold leading-none">{value.getDate()}</span>
    </div>
  );
}
