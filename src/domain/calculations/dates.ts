const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Returns today's local calendar date as YYYY-MM-DD without UTC drift. */
export function getTodayCalendarDate(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getYearFromDate(dateStr: string): number {
  return Number(dateStr.slice(0, 4));
}

export function getMonthFromDate(dateStr: string): number {
  return Number(dateStr.slice(5, 7)); // 1..12
}

export function getDayFromDate(dateStr: string): number {
  return Number(dateStr.slice(8, 10)); // 1..31
}

export function getMonthName(month: number, short = false): string {
  const idx = month - 1;
  if (idx < 0 || idx > 11) return "";
  return short ? SHORT_MONTHS[idx] : MONTH_NAMES[idx];
}

/**
 * Formats a YYYY-MM-DD calendar date safely without creating timezone-shifted Date objects.
 */
export function formatCalendarDate(
  dateStr: string,
  style: "long" | "medium" | "short" = "medium"
): string {
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!year || !month || !day) return dateStr;

  if (style === "long") {
    return `${day} ${getMonthName(month)} ${year}`;
  }
  if (style === "short") {
    return `${day} ${getMonthName(month, true)}`;
  }
  return `${day} ${getMonthName(month, true)} ${year}`;
}

export function isFutureCalendarDate(dateStr: string, today = getTodayCalendarDate()): boolean {
  return dateStr > today;
}

export function defaultStatusForDate(dateStr: string, today = getTodayCalendarDate()) {
  return isFutureCalendarDate(dateStr, today) ? "planned" : "completed";
}

