/** Default time zone for calendar-date rules such as "today". */
export const DEFAULT_APP_TIMEZONE = "Asia/Kolkata";

export function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/**
 * Calendar date (YYYY-MM-DD) of an instant in an IANA time zone. Reading dates
 * are calendar dates, so "today" must follow the app time zone, not the
 * server's UTC clock.
 */
export function dateStringInTimeZone(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const part = (type: "year" | "month" | "day") => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year").padStart(4, "0")}-${part("month")}-${part("day")}`;
}
