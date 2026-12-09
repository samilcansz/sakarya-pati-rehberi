const monthYear = new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric", timeZone: "UTC" });
const dayMonthYear = new Intl.DateTimeFormat("tr-TR", {
  day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Istanbul",
});

/** "2026-12-06" (date sütunu) → "Aralık 2026" */
export function formatMonthYear(isoDate: string): string {
  const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
  const text = monthYear.format(new Date(Date.UTC(y, m - 1, d || 1)));
  return text.charAt(0).toLocaleUpperCase("tr") + text.slice(1);
}

const longDate = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** "2026-12-08" → "8 Aralık 2026" (blog ve haber tarihleri) */
export function formatLongDate(isoDate: string): string {
  const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
  return longDate.format(new Date(Date.UTC(y, m - 1, d)));
}

/** timestamptz → "06.12.2026" */
export function formatDate(timestamp: string): string {
  return dayMonthYear.format(new Date(timestamp));
}
