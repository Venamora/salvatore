export const JAKARTA_TIMEZONE = "Asia/Jakarta";
export const MASKED_IDR = "Rp ••••••";

const idrIntegerFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

/**
 * Formats an integer Rupiah amount as "Rp 28.000" (or "-Rp 28.000" for negatives).
 */
export function formatIdr(amount: number, options?: { hidden?: boolean }): string {
  if (options?.hidden) {
    return MASKED_IDR;
  }

  const rounded = Math.trunc(amount);
  const absFormatted = idrIntegerFormatter.format(Math.abs(rounded));
  return rounded < 0 ? `-Rp ${absFormatted}` : `Rp ${absFormatted}`;
}

/**
 * Formats an integer Rupiah amount with explicit +/- sign for activity rows.
 */
export function formatSignedIdr(
  amount: number,
  direction: "in" | "out",
  options?: { hidden?: boolean },
): string {
  if (options?.hidden) {
    return MASKED_IDR;
  }

  const absFormatted = idrIntegerFormatter.format(Math.abs(Math.trunc(amount)));
  return direction === "in" ? `+Rp ${absFormatted}` : `-Rp ${absFormatted}`;
}

/**
 * Compact Rupiah formatter strictly for chart axis labels (e.g. "Rp 1,2M", "Rp 450K").
 */
export function formatCompactIdr(amount: number): string {
  const abs = Math.abs(Math.trunc(amount));
  const prefix = amount < 0 ? "-Rp " : "Rp ";

  if (abs >= 1_000_000_000) {
    return `${prefix}${(abs / 1_000_000_000).toFixed(1).replace(".", ",")}B`;
  }
  if (abs >= 1_000_000) {
    return `${prefix}${(abs / 1_000_000).toFixed(1).replace(".", ",")}M`;
  }
  if (abs >= 1_000) {
    return `${prefix}${Math.round(abs / 1_000)}K`;
  }
  return `${prefix}${abs}`;
}

/**
 * Returns the current calendar date/time formatted in ISO-8601 with +07:00 WIB offset.
 */
export function getJakartaNowIso(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: JAKARTA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = map.hour === "24" ? "00" : map.hour;
  return `${map.year}-${map.month}-${map.day}T${hour}:${map.minute}:${map.second}+07:00`;
}

/**
 * Returns "YYYY-MM" in Asia/Jakarta timezone.
 */
export function getJakartaMonthKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: JAKARTA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}`;
}

/**
 * Returns "YYYY-MM-DD" in Asia/Jakarta timezone.
 */
export function getJakartaDateKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: JAKARTA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

export function formatJakartaDate(date: Date | string): string {
  const value = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: JAKARTA_TIMEZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(value);
}

export function formatJakartaTime(date: Date | string): string {
  const value = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: JAKARTA_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(value);
}

/**
 * Given "YYYY-MM", returns inclusive start and exclusive end Date bounds in UTC
 * corresponding to the Asia/Jakarta (UTC+7) calendar month.
 */
export function getJakartaMonthBoundsUtc(month: string): {
  start: Date;
  end: Date;
} {
  const [yearStr, monthStr] = month.split("-");
  const year = Number(yearStr);
  const monthIndex = Number(monthStr) - 1;

  const start = new Date(Date.UTC(year, monthIndex, 1, -7, 0, 0, 0));
  const end = new Date(Date.UTC(year, monthIndex + 1, 1, -7, 0, 0, 0));
  return { start, end };
}

/**
 * Shifts a "YYYY-MM" month key by delta months (e.g., -1 for previous, +1 for next).
 */
export function shiftMonthKey(month: string, delta: number): string {
  const [yearStr, monthStr] = month.split("-");
  const date = new Date(Date.UTC(Number(yearStr), Number(monthStr) - 1 + delta, 1));
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

/**
 * Formats "YYYY-MM" as "December 2026".
 */
export function formatMonthLabel(month: string): string {
  const [yearStr, monthStr] = month.split("-");
  const date = new Date(Date.UTC(Number(yearStr), Number(monthStr) - 1, 15));
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(date);
}

/**
 * Converts a Date or ISO string to "YYYY-MM-DDTHH:mm" in Asia/Jakarta for <input type="datetime-local">.
 */
export function toJakartaDatetimeLocal(date: Date | string = new Date()): string {
  const value = typeof date === "string" ? new Date(date) : date;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: JAKARTA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(value);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = map.hour === "24" ? "00" : map.hour;
  return `${map.year}-${map.month}-${map.day}T${hour}:${map.minute}`;
}

/**
 * Converts a "YYYY-MM-DDTHH:mm" value interpreted in Asia/Jakarta (+07:00) into an ISO-8601 UTC string.
 */
export function fromJakartaDatetimeLocal(localValue: string): string {
  const normalized = localValue.length === 16 ? `${localValue}:00` : localValue;
  return new Date(`${normalized}+07:00`).toISOString();
}

/**
 * Formats a Jakarta date key ("YYYY-MM-DD") into "Today", "Yesterday", or "12 Dec".
 */
export function formatRelativeJakartaDay(
  dateKey: string,
  now: Date = new Date(),
): string {
  const todayKey = getJakartaDateKey(now);
  if (dateKey === todayKey) return "Today";

  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  if (dateKey === getJakartaDateKey(yesterday)) return "Yesterday";

  const [y, m, d] = dateKey.split("-").map(Number);
  const currentYear = Number(todayKey.slice(0, 4));
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    ...(y !== currentYear ? { year: "numeric" } : {}),
  }).format(dt);
}
