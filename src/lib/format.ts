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
