export const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

export const DAY_NAMES_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const;

function parseISOParts(dateISO: string): { year: number; month: number; day: number } | null {
  const parts = dateISO.split('-');
  if (parts.length !== 3) return null;
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  const day = parseInt(parts[2], 10);
  if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day)) return null;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

function resolveDayName(dateISO: string, dayNameID?: string): string {
  if (dayNameID && dayNameID.trim()) return dayNameID.trim();
  const parsed = parseISOParts(dateISO);
  if (!parsed) return '';
  const dt = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
  return DAY_NAMES_ID[dt.getUTCDay()] ?? '';
}

export function formatMonthYearID(dateISO: string): string {
  const parsed = parseISOParts(dateISO);
  if (!parsed) return '';
  return `${MONTH_NAMES_ID[parsed.month - 1] || ''} ${parsed.year}`.trim();
}

export function formatFullDateID(dateISO: string, dayNameID?: string): string {
  const parsed = parseISOParts(dateISO);
  if (!parsed) return dateISO;
  const dayLabel = resolveDayName(dateISO, dayNameID);
  const monthLabel = MONTH_SHORT_ID[parsed.month - 1] || '';
  return dayLabel
    ? `${dayLabel}, ${parsed.day} ${monthLabel} ${parsed.year}`
    : `${parsed.day} ${monthLabel} ${parsed.year}`;
}

export function formatShortDateID(dateISO: string, dayNameID?: string): string {
  const parsed = parseISOParts(dateISO);
  if (!parsed) return dateISO;
  const dayLabel = resolveDayName(dateISO, dayNameID);
  const shortDay = dayLabel ? dayLabel.slice(0, 3) : '';
  const monthLabel = MONTH_SHORT_ID[parsed.month - 1] || '';
  return shortDay
    ? `${shortDay}, ${parsed.day} ${monthLabel}`
    : `${parsed.day} ${monthLabel}`;
}

export function getLocalTodayISO(now: Date = new Date()): string {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
