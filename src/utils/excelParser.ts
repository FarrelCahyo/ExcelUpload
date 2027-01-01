import JSZip from 'jszip';
import type { WorkBook, WorkSheet, CellObject, Range } from 'xlsx';
import {
  DailyStatus,
  DaySchedule,
  LeaveEntry,
  MonthlyPICItem,
  NurseDaySummary,
  ParsedScheduleBook,
  ShiftPeriod,
  SlotAssignment,
  SwapOverride,
  TimePrioritySource,
} from '../types/schedule';
import { DAY_NAMES_ID } from './dateFormat';

export const MAX_EXCEL_FILE_BYTES = 10 * 1024 * 1024;
const MAX_EXTRACTED_XML_BYTES = 25 * 1024 * 1024;
export const SUPPORTED_EXTENSIONS = ['.xlsx', '.xls', '.xlsm', '.ods', '.csv'] as const;

const DEFAULT_DAY_COL_MAP: Record<number, number> = {
  1: 1, // B: Senin
  2: 2, // C: Selasa
  3: 3, // D: Rabu
  4: 4, // E: Kamis
  5: 5, // F: Jumat
  6: 6, // G: Sabtu
};

const WEEKDAY_HEADER_MAP: Array<{ pattern: RegExp; dayOfWeek: number }> = [
  { pattern: /^(?:senin|sen|monday|mon)$/i, dayOfWeek: 1 },
  { pattern: /^(?:selasa|sel|tuesday|tue)$/i, dayOfWeek: 2 },
  { pattern: /^(?:rabu|rab|wednesday|wed)$/i, dayOfWeek: 3 },
  { pattern: /^(?:kamis|kam|thursday|thu)$/i, dayOfWeek: 4 },
  { pattern: /^(?:jum['’]?at|jum|friday|fri)$/i, dayOfWeek: 5 },
  { pattern: /^(?:sabtu|sab|saturday|sat)$/i, dayOfWeek: 6 },
];

const CANONICAL_NURSES: Record<string, string> = {
  afiz: 'Afiz',
  lulut: 'Lulut',
  nabila: 'Nabila',
  firda: 'Firda',
  endang: 'Endang',
  'dewi s': 'Dewi S',
  'dewi l': 'Dewi L',
  'suci p': 'Suci P',
  'suci n': 'Suci N',
  ovylia: 'Ovylia',
  adung: 'Adung',
  adelina: 'Adelina',
  'adelin a': 'Adelina',
  adel: 'Adelina',
  novisa: 'Novisa',
  novica: 'Novisa',
  mirada: 'Mirada',
  naela: 'Naela',
  'nurul u': 'Nurul U',
  'dwi ulfa': 'Dwi Ulfa',
  latifah: 'Latifah',
  'rina a': 'Rina A',
  'dian sl': 'Dian SL',
  'dian a': 'Dian A',
  mega: 'Mega',
  lita: 'Lita',
  'siti anifah': 'Siti Anifah',
  kristi: 'Kristi',
  indri: 'Indri',
  desi: 'Desi',
  armelia: 'Armelia',
  endhah: 'Endhah',
  ina: 'Ina',
  'rizki p': 'Rizki P',
  arista: 'Arista',
  wahyuni: 'Wahyuni',
  zumrotus: 'Zumrotus',
  supaati: 'Supaati',
  nike: 'Nike',
  indita: 'Indita',
  dika: 'Dika',
  'jihan n': 'Jihan N',
  maya: 'Maya',
  risma: 'Risma',
  rika: 'Rika',
  russana: 'Russana',
  yetty: 'Yetty',
  melly: 'Melly',
  winda: 'Winda',
  ria: 'Ria',
  maria: 'Maria',
};

const MONTH_NAME_MAP: Record<string, number> = {
  januari: 1,
  january: 1,
  jan: 1,
  februari: 2,
  february: 2,
  feb: 2,
  maret: 3,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  mei: 5,
  may: 5,
  juni: 6,
  june: 6,
  jun: 6,
  juli: 7,
  july: 7,
  jul: 7,
  agustus: 8,
  august: 8,
  agu: 8,
  aug: 8,
  september: 9,
  sept: 9,
  sep: 9,
  oktober: 10,
  october: 10,
  okt: 10,
  oct: 10,
  november: 11,
  nopember: 11,
  nov: 11,
  nop: 11,
  desember: 12,
  december: 12,
  des: 12,
  dec: 12,
};

// Strict doctor prefix requiring a literal dot after normalization ("drg.", "dr.", "prof.")
const DOCTOR_LINE_REGEX = /(?:^|[\s,;/(])(?:drg|dr|prof)\.\s*[a-zA-Z]/i;
const DOCTOR_START_REGEX = /^(?:drg|dr|prof)\.\s*[a-zA-Z]/i;

const LEAVE_ROW_IGNORE_REGEX = /^(?:NB:|Semarang|PENCEGAHAN|plus\s+cluster|Lembur|PELATIHAN|CATATAN|KETERANGAN)/i;
const LEAVE_ENTRY_REGEX = /^(.+?)\s+(cuti(?:\s+\w+)?|lp)\b/i;

export function normalizeNurseName(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  const lower = cleaned.toLowerCase();
  if (CANONICAL_NURSES[lower]) {
    return CANONICAL_NURSES[lower];
  }
  return cleaned
    .split(' ')
    .map((w) =>
      w.length <= 2 && w === w.toUpperCase()
        ? w
        : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
    )
    .join(' ');
}

export function escapeCsvCell(value: string): string {
  const raw = String(value ?? '');
  const needsPrefix = /^[=+\-@\t\r]/.test(raw) || /^[=+\-@\t\r]/.test(raw.trimStart());
  const safe = needsPrefix ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function normalizeDoctorTypos(text: string): string {
  return text
    .replace(/\bdrr\.\s*/gi, 'dr. ')
    .replace(/\b(drg|dr|prof),/gi, '$1. ');
}

function formatHourString(rawNum: string): { formatted: string; minutes: number } {
  const normalized = rawNum.replace(':', '.').trim();
  const parts = normalized.split('.');
  const h = parseInt(parts[0], 10);
  const m = parts[1] ? parseInt(parts[1].padEnd(2, '0').slice(0, 2), 10) : 0;
  const hh = String(h).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  return {
    formatted: `${hh}.${mm}`,
    minutes: h * 60 + m,
  };
}

function parseShiftIndukTime(rawInduk: string): {
  formatted: string;
  minutes: number;
  displayNote: string;
} {
  const clean = rawInduk.trim();
  if (!clean) {
    return { formatted: '07.00', minutes: 420, displayNote: 'Jam 7' };
  }
  if (clean === '07.14') {
    return { formatted: '07.00', minutes: 420, displayNote: '07.00–14.00 (07.14)' };
  }
  if (clean === '14.21') {
    return { formatted: '14.00', minutes: 840, displayNote: '14.00–21.00 (14.21)' };
  }
  const match = clean.match(/(\d{1,2}(?:[.:]\d{2})?)/);
  if (match) {
    const parsed = formatHourString(match[1]);
    return { ...parsed, displayNote: clean };
  }
  return { formatted: '07.00', minutes: 420, displayNote: clean };
}

function extractTimeNote(
  text: string
): { time: string; minutes: number; rawMatch: string; remaining: string } | null {
  const regex =
    /\b(?:(?:masuk|msk)\s*(?:jam|ajm|j\.?)?\s*(\d{1,2}(?:[.:]\d{2})?)|(?:jam|ajm|j\.?)\s*(\d{1,2}(?:[.:]\d{2})?))\b/i;
  const m = text.match(regex);
  if (m) {
    const numStr = m[1] || m[2];
    const numVal = parseFloat(numStr.replace(':', '.'));
    if (!Number.isNaN(numVal) && numVal >= 5 && numVal <= 23) {
      const { formatted, minutes } = formatHourString(numStr);
      const remaining = text
        .replace(m[0], '')
        .replace(/^[\s,/+-]+|[\s,/+-]+$/g, '')
        .trim();
      return {
        time: formatted,
        minutes,
        rawMatch: m[0].trim(),
        remaining,
      };
    }
  }

  // Standalone clock token like "08:00", "08.00", "08:00-14:00" when cell has no doctor/other noise
  const standalone = text.match(/^(?:pukul\s+)?(\d{1,2}[:.]\d{2})(?:\s*[-–]\s*\d{1,2}[:.]\d{2})?$/i);
  if (standalone) {
    const numStr = standalone[1];
    const [hStr, mStr] = numStr.split(/[:.]/);
    const h = parseInt(hStr, 10);
    const min = parseInt(mStr, 10);
    if (h >= 5 && h <= 23 && min >= 0 && min <= 59) {
      const { formatted, minutes } = formatHourString(numStr);
      return {
        time: formatted,
        minutes,
        rawMatch: text.trim(),
        remaining: '',
      };
    }
  }

  return null;
}

function parseDayColumnBlock(cells: string[]): {
  doctors: string[];
  tasks: string[];
  prio2Time?: { time: string; minutes: number; rawNote: string };
} {
  const doctors: string[] = [];
  const tasks: string[] = [];
  let prio2Time: { time: string; minutes: number; rawNote: string } | undefined;

  for (const rawCell of cells) {
    const normalizedCell = normalizeDoctorTypos(rawCell);

    const chunks = normalizedCell
      .split(/\s{2,}|\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (let chunk of chunks) {
      const timeHit = extractTimeNote(chunk);
      if (timeHit) {
        if (!prio2Time) {
          prio2Time = {
            time: timeHit.time,
            minutes: timeHit.minutes,
            rawNote: timeHit.rawMatch,
          };
        }
        chunk = timeHit.remaining;
        if (!chunk) continue;
      }

      if (DOCTOR_LINE_REGEX.test(chunk)) {
        if (/\/\s*5R1P/i.test(chunk)) {
          const [docPart, taskPart] = chunk.split('/').map((s) => s.trim());
          if (docPart) doctors.push(docPart);
          if (taskPart) tasks.push(taskPart);
        } else if (/,\s*(?:gizi|TTV)/i.test(chunk)) {
          const idx = chunk.lastIndexOf(',');
          const docPart = chunk.slice(0, idx).trim();
          const taskPart = chunk.slice(idx + 1).trim();
          if (docPart) doctors.push(docPart);
          if (taskPart) tasks.push(taskPart);
        } else {
          doctors.push(chunk.replace(/\s+/g, ' ').trim());
        }
      } else {
        tasks.push(chunk.replace(/\s+/g, ' ').trim());
      }
    }
  }

  return {
    doctors: Array.from(new Set(doctors)),
    tasks: Array.from(new Set(tasks)),
    prio2Time,
  };
}

function parseDateColumnBlock(cells: string[]): {
  nurses: Array<{
    nurseName: string;
    inlineTime?: { time: string; minutes: number; rawNote: string };
    inlineNote?: string;
    isAllAssistants?: boolean;
  }>;
  blockTimeNote?: { time: string; minutes: number; rawNote: string };
  dateNotes: string[];
  extraDoctors: string[];
} {
  const nurses: Array<{
    nurseName: string;
    inlineTime?: { time: string; minutes: number; rawNote: string };
    inlineNote?: string;
    isAllAssistants?: boolean;
  }> = [];
  let blockTimeNote: { time: string; minutes: number; rawNote: string } | undefined;
  const dateNotes: string[] = [];
  const extraDoctors: string[] = [];

  for (const rawCell of cells) {
    const lines = rawCell
      .split(/\r?\n/)
      .map((s) => s.replace(/\s+/g, ' ').trim())
      .filter(Boolean);

    for (const line of lines) {
      const normalizedLine = normalizeDoctorTypos(line);

      if (/semua\s+asisten/i.test(normalizedLine)) {
        nurses.push({
          nurseName: 'Semua Asisten',
          isAllAssistants: true,
        });
        continue;
      }

      if (DOCTOR_START_REGEX.test(normalizedLine)) {
        extraDoctors.push(normalizedLine);
        continue;
      }

      const segments =
        normalizedLine.includes('/') && !/\b(?:on\s*call|shift\s*\d)\b/i.test(normalizedLine)
          ? normalizedLine
              .split(/\s*\/\s*/)
              .map((s) => s.trim())
              .filter(Boolean)
          : [normalizedLine];

      for (const trimmed of segments) {
        if (/semua\s+asisten/i.test(trimmed)) {
          nurses.push({
            nurseName: 'Semua Asisten',
            isAllAssistants: true,
          });
          continue;
        }

        const timeHit = extractTimeNote(trimmed);
        if (timeHit && !timeHit.remaining) {
          blockTimeNote = {
            time: timeHit.time,
            minutes: timeHit.minutes,
            rawNote: timeHit.rawMatch,
          };
          continue;
        }

        if (
          /^(?:MCU|TLJ\s*dl|Latihan|On\s*call)$/i.test(trimmed) ||
          /\bdl$/i.test(trimmed)
        ) {
          dateNotes.push(trimmed);
          continue;
        }

        if (DOCTOR_START_REGEX.test(trimmed)) {
          extraDoctors.push(trimmed);
          continue;
        }

        let working = trimmed;
        let inlineTime: { time: string; minutes: number; rawNote: string } | undefined;
        let inlineNote: string | undefined;

        if (timeHit && timeHit.remaining) {
          inlineTime = {
            time: timeHit.time,
            minutes: timeHit.minutes,
            rawNote: timeHit.rawMatch,
          };
          working = timeHit.remaining;
        }

        if (/latihan\s+lomba/i.test(working)) {
          inlineNote = 'latihan lomba';
          working = working.replace(/latihan\s+lomba/i, '').trim();
        }

        if (working) {
          nurses.push({
            nurseName: normalizeNurseName(working),
            inlineTime,
            inlineNote,
          });
        }
      }
    }
  }

  return { nurses, blockTimeNote, dateNotes, extraDoctors };
}

function buildDateInfo(
  year: number,
  month: number,
  day: number
): { dateISO: string; dayOfWeek: number; dayNameID: string } | null {
  if (year < 1990 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  // Guard against Date.UTC rollover (e.g. 32/13/2026 or 31/02/2026)
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  const dayOfWeek = dt.getUTCDay();
  return {
    dateISO: `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    dayOfWeek,
    dayNameID: DAY_NAMES_ID[dayOfWeek],
  };
}

function parseExcelSerialNumber(
  num: number,
  date1904: boolean
): { dateISO: string; dayOfWeek: number; dayNameID: string } | null {
  if (!Number.isFinite(num)) return null;
  // Reasonable spreadsheet date serial range (~2004–2064 for 1900 epoch, ~2000–2060 for 1904)
  const dayFloor = Math.floor(num);
  if (dayFloor < 36526 || dayFloor > 60000) return null;

  const baseUtcMs = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
  const dt = new Date(baseUtcMs + dayFloor * 86400 * 1000);
  return buildDateInfo(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function parseFlexibleDateString(
  raw: string,
  date1904 = false
): { dateISO: string; dayOfWeek: number; dayNameID: string } | null {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!clean) return null;

  // 1. Numeric Excel serial (integer or float like "46334" or "46334.5")
  if (/^\d{5}(?:\.\d+)?$/.test(clean)) {
    const num = parseFloat(clean);
    return parseExcelSerialNumber(num, date1904);
  }

  // 2. ISO date "YYYY-MM-DD" or "YYYY/MM/DD"
  const isoMatch = clean.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoMatch) {
    return buildDateInfo(
      parseInt(isoMatch[1], 10),
      parseInt(isoMatch[2], 10),
      parseInt(isoMatch[3], 10)
    );
  }

  // 3. DMY date "DD/MM/YYYY" or "DD-MM-YYYY" (with strict rollover rejection)
  const dmyMatch = clean.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    return buildDateInfo(
      parseInt(dmyMatch[3], 10),
      parseInt(dmyMatch[2], 10),
      parseInt(dmyMatch[1], 10)
    );
  }

  // 4. Text month date in ID/EN: "8 Nov 2026", "11 November 2026", "08-Nov-2026"
  const textMonthMatch = clean.match(/^(\d{1,2})[\s\-/]+([a-zA-Z]+)[\s\-/,]+(\d{4})$/);
  if (textMonthMatch) {
    const dd = parseInt(textMonthMatch[1], 10);
    const monthKey = textMonthMatch[2].toLowerCase().replace(/\.$/, '');
    const yyyy = parseInt(textMonthMatch[3], 10);
    const mm = MONTH_NAME_MAP[monthKey];
    if (mm) {
      return buildDateInfo(yyyy, mm, dd);
    }
  }

  return null;
}

function parseCellDate(
  cell: CellObject | undefined,
  date1904: boolean
): { dateISO: string; dayOfWeek: number; dayNameID: string } | null {
  if (!cell || cell.t === 'e' || cell.t === 'b' || cell.t === 'z') return null;

  if (cell.t === 'd' && cell.v instanceof Date) {
    return buildDateInfo(
      cell.v.getUTCFullYear(),
      cell.v.getUTCMonth() + 1,
      cell.v.getUTCDate()
    );
  }

  if (cell.t === 'n' && typeof cell.v === 'number') {
    return parseExcelSerialNumber(cell.v, date1904);
  }

  if (cell.v !== undefined && cell.v !== null) {
    const fromV = parseFlexibleDateString(String(cell.v), date1904);
    if (fromV) return fromV;
  }

  if (cell.w) {
    return parseFlexibleDateString(cell.w, date1904);
  }

  return null;
}

function extractDeclaredMonthYears(monthLabel: string): Array<{ year: number; month: number }> {
  const tokens: Array<{ month: number; index: number; explicitYear?: number }> = [];
  const lower = monthLabel.toLowerCase();

  // Match distinct full/short month names in text order (avoid overlapping matches)
  const monthRegex = new RegExp(
    `\\b(${Object.keys(MONTH_NAME_MAP)
      .sort((a, b) => b.length - a.length)
      .join('|')})\\b(?:\\s+(20\\d{2}))?`,
    'gi'
  );
  let m: RegExpExecArray | null;
  while ((m = monthRegex.exec(lower)) !== null) {
    const monthNum = MONTH_NAME_MAP[m[1].toLowerCase()];
    if (!monthNum) continue;
    tokens.push({
      month: monthNum,
      index: m.index,
      explicitYear: m[2] ? parseInt(m[2], 10) : undefined,
    });
  }

  if (tokens.length === 0) return [];

  const yearMatches = Array.from(lower.matchAll(/\b(20\d{2})\b/g));
  const fallbackYear = yearMatches.length > 0 ? parseInt(yearMatches[yearMatches.length - 1][1], 10) : null;
  if (!fallbackYear) return [];

  const results: Array<{ year: number; month: number }> = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    let year = tok.explicitYear ?? fallbackYear;
    // Handle cross-year title like "DESEMBER - JANUARI 2027"
    if (!tok.explicitYear && i + 1 < tokens.length) {
      const nextTok = tokens[i + 1];
      if (tok.month > nextTok.month) {
        year = (nextTok.explicitYear ?? fallbackYear) - 1;
      }
    }
    if (!results.some((r) => r.year === year && r.month === tok.month)) {
      results.push({ year, month: tok.month });
    }
  }
  return results;
}

function filterStaleOffMonthColumns<T extends { dateISO: string }>(
  dateColumns: T[],
  monthLabel: string
): T[] {
  const declaredList = extractDeclaredMonthYears(monthLabel);
  if (declaredList.length === 0) return dateColumns;

  const targetPrefixes = declaredList.map(
    (d) => `${d.year}-${String(d.month).padStart(2, '0')}-`
  );
  const hasAnyTargetMonth = dateColumns.some((c) =>
    targetPrefixes.some((prefix) => c.dateISO.startsWith(prefix))
  );
  if (!hasAnyTargetMonth) return dateColumns;

  const THREE_DAYS_MS = 3 * 86400 * 1000;
  return dateColumns.filter((c) => {
    if (targetPrefixes.some((prefix) => c.dateISO.startsWith(prefix))) return true;
    const [y, m, d] = c.dateISO.split('-').map((n) => parseInt(n, 10));
    const colMs = Date.UTC(y, m - 1, d);
    return declaredList.some((dec) => {
      const monthStartMs = Date.UTC(dec.year, dec.month - 1, 1);
      const monthEndMs = Date.UTC(dec.year, dec.month, 0);
      return colMs >= monthStartMs - THREE_DAYS_MS && colMs <= monthEndMs + THREE_DAYS_MS;
    });
  });
}

function getFileExtension(fileName: string): string {
  const dotIdx = fileName.lastIndexOf('.');
  return dotIdx >= 0 ? fileName.slice(dotIdx).toLowerCase() : '';
}

function isZipMagic(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    ((bytes[2] === 0x03 && bytes[3] === 0x04) ||
      (bytes[2] === 0x05 && bytes[3] === 0x06) ||
      (bytes[2] === 0x07 && bytes[3] === 0x08))
  );
}

function isCfbMagic(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 8 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0 &&
    bytes[4] === 0xa1 &&
    bytes[5] === 0xb1 &&
    bytes[6] === 0x1a &&
    bytes[7] === 0xe1
  );
}

function isRawBiffMagic(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 2 &&
    bytes[0] === 0x09 &&
    (bytes[1] === 0x08 || bytes[1] === 0x04 || bytes[1] === 0x02 || bytes[1] === 0x00)
  );
}

function validateFileBasics(buffer: ArrayBuffer, fileName: string): {
  ext: string;
  bytes: Uint8Array;
  isZip: boolean;
  isCsv: boolean;
} {
  if (!buffer || buffer.byteLength === 0) {
    throw new Error(`File "${fileName}" kosong. Pilih file jadwal (.xlsx, .xls, .xlsm, .ods, atau .csv) yang berisi data.`);
  }
  if (buffer.byteLength > MAX_EXCEL_FILE_BYTES) {
    throw new Error(
      `Ukuran file "${fileName}" melebihi batas maksimal 10 MB. Kompres atau pisahkan sheet terlebih dahulu.`
    );
  }

  const ext = getFileExtension(fileName);
  const bytes = new Uint8Array(buffer);
  const zipFlag = isZipMagic(bytes);
  const cfbFlag = isCfbMagic(bytes);
  const biffFlag = isRawBiffMagic(bytes);
  const isCsv = ext === '.csv';

  if (ext && !(SUPPORTED_EXTENSIONS as readonly string[]).includes(ext)) {
    throw new Error(
      `Format "${ext}" belum didukung. Gunakan file .xlsx, .xls, .xlsm, .ods, atau .csv.`
    );
  }

  // Reject arbitrary garbage pretending to be .xlsx/.xlsm/.ods/.xls
  if (!isCsv && !zipFlag && !cfbFlag && !biffFlag) {
    throw new Error(
      `File "${fileName}" bukan file spreadsheet yang valid atau filenya rusak. Format didukung: .xlsx, .xls, .xlsm, .ods, .csv.`
    );
  }

  return { ext, bytes, isZip: zipFlag, isCsv };
}

function mapReadError(err: unknown, fileName: string): Error {
  const rawMsg = err instanceof Error ? err.message : String(err);
  if (/password|encrypt/i.test(rawMsg)) {
    return new Error(
      `File "${fileName}" terproteksi password / terenkripsi. Buka password di Excel lalu simpan ulang sebelum diunggah.`
    );
  }
  if (/melebihi batas|tidak ditemukan|bukan file spreadsheet|Format .* belum didukung|kosong|kolom tanggal/i.test(rawMsg)) {
    return err instanceof Error ? err : new Error(rawMsg);
  }
  return new Error(
    `Gagal membaca "${fileName}". Pastikan file tidak rusak dan berformat .xlsx, .xls, .xlsm, .ods, atau .csv.`
  );
}

async function readXmlSafe(
  zip: JSZip,
  path: string,
  budget: { used: number }
): Promise<string | null> {
  const entry = zip.file(path);
  if (!entry) return null;

  const meta = entry as unknown as { _data?: { uncompressedSize?: number } };
  if (
    typeof meta._data?.uncompressedSize === 'number' &&
    budget.used + meta._data.uncompressedSize > MAX_EXTRACTED_XML_BYTES
  ) {
    throw new Error('Ukuran isi file Excel setelah diekstrak melebihi batas aman 25 MB.');
  }

  const text = await entry.async('string');
  budget.used += text.length;
  if (budget.used > MAX_EXTRACTED_XML_BYTES) {
    throw new Error('Ukuran isi file Excel setelah diekstrak melebihi batas aman 25 MB.');
  }
  return text;
}

function getAttrByLocalName(el: Element, localName: string): string | null {
  for (let i = 0; i < el.attributes.length; i += 1) {
    const attr = el.attributes[i];
    if (attr.localName === localName || attr.name === localName) {
      return attr.value;
    }
  }
  return null;
}

function resolveZipTarget(target: string): string {
  let clean = target;
  try {
    clean = decodeURIComponent(target);
  } catch {
    clean = target;
  }
  clean = clean.replace(/\\/g, '/');
  if (clean.startsWith('/')) {
    return clean.slice(1);
  }
  const parts = ['xl', ...clean.split('/')];
  const normalized: string[] = [];
  for (const seg of parts) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      normalized.pop();
    } else {
      normalized.push(seg);
    }
  }
  return normalized.join('/');
}

interface XlsxLayoutMeta {
  bdrGrid: Record<string, [string | null, string | null]>;
  merges: Array<{ s: { r: number; c: number }; e: { r: number; c: number } }>;
}

function parseA1Ref(ref: string): { r: number; c: number } | null {
  const m = ref.match(/^([A-Z]+)(\d+)$/i);
  if (!m) return null;
  const colStr = m[1].toUpperCase();
  let colIdx = 0;
  for (let i = 0; i < colStr.length; i += 1) {
    colIdx = colIdx * 26 + (colStr.charCodeAt(i) - 64);
  }
  return { r: parseInt(m[2], 10) - 1, c: colIdx - 1 };
}

async function extractXlsxBordersAndMerges(
  buffer: ArrayBuffer,
  targetSheetName: string
): Promise<XlsxLayoutMeta> {
  const empty: XlsxLayoutMeta = { bdrGrid: {}, merges: [] };
  if (typeof DOMParser === 'undefined') return empty;

  const zip = await JSZip.loadAsync(buffer);
  const budget = { used: 0 };

  const wbXml = await readXmlSafe(zip, 'xl/workbook.xml', budget);
  if (!wbXml) return empty;

  const parser = new DOMParser();
  const wbDoc = parser.parseFromString(wbXml, 'application/xml');
  const sheetEls = Array.from(wbDoc.getElementsByTagNameNS('*', 'sheet'));

  let matchedRId: string | null = null;
  let matchedIndex = -1;
  for (let i = 0; i < sheetEls.length; i += 1) {
    const el = sheetEls[i];
    const name = getAttrByLocalName(el, 'name');
    if (name === targetSheetName) {
      matchedRId = getAttrByLocalName(el, 'id');
      matchedIndex = i + 1;
      break;
    }
  }
  if (matchedIndex < 0) return empty;

  let sheetPath = `xl/worksheets/sheet${matchedIndex}.xml`;
  const relsXml = await readXmlSafe(zip, 'xl/_rels/workbook.xml.rels', budget);
  if (relsXml && matchedRId) {
    const relsDoc = parser.parseFromString(relsXml, 'application/xml');
    const relEls = Array.from(relsDoc.getElementsByTagNameNS('*', 'Relationship'));
    for (const rel of relEls) {
      const id = getAttrByLocalName(rel, 'Id');
      const target = getAttrByLocalName(rel, 'Target');
      if (id === matchedRId && target) {
        sheetPath = resolveZipTarget(target);
        break;
      }
    }
  }

  // Extract top/bottom borders from styles.xml
  const xfsBorderMap: Array<[string | null, string | null]> = [];
  const stylesXml = await readXmlSafe(zip, 'xl/styles.xml', budget);
  if (stylesXml) {
    const stylesDoc = parser.parseFromString(stylesXml, 'application/xml');
    const borders: Array<[string | null, string | null]> = [];
    const bordersParent = stylesDoc.getElementsByTagNameNS('*', 'borders')[0];
    if (bordersParent) {
      const borderEls = Array.from(bordersParent.getElementsByTagNameNS('*', 'border'));
      for (const bEl of borderEls) {
        const topEl = bEl.getElementsByTagNameNS('*', 'top')[0];
        const botEl = bEl.getElementsByTagNameNS('*', 'bottom')[0];
        borders.push([
          topEl ? getAttrByLocalName(topEl, 'style') : null,
          botEl ? getAttrByLocalName(botEl, 'style') : null,
        ]);
      }
    }
    const cellXfsParent = stylesDoc.getElementsByTagNameNS('*', 'cellXfs')[0];
    if (cellXfsParent) {
      const xfEls = Array.from(cellXfsParent.getElementsByTagNameNS('*', 'xf'));
      for (const xf of xfEls) {
        const bIdStr = getAttrByLocalName(xf, 'borderId');
        const bId = bIdStr ? parseInt(bIdStr, 10) : 0;
        xfsBorderMap.push(borders[bId] || [null, null]);
      }
    }
  }

  const wsXml = await readXmlSafe(zip, sheetPath, budget);
  if (!wsXml) return empty;
  const wsDoc = parser.parseFromString(wsXml, 'application/xml');

  // Extract borders for Columns A (0) and B (1) only
  const bdrGrid: Record<string, [string | null, string | null]> = {};
  const cellEls = Array.from(wsDoc.getElementsByTagNameNS('*', 'c'));
  for (const cEl of cellEls) {
    const ref = getAttrByLocalName(cEl, 'r');
    if (!ref || !/^[AB]\d+$/i.test(ref)) continue;
    const sStr = getAttrByLocalName(cEl, 's');
    if (!sStr) continue;
    const sIdx = parseInt(sStr, 10);
    const borderPair = xfsBorderMap[sIdx];
    if (!borderPair || (!borderPair[0] && !borderPair[1])) continue;
    const addr = parseA1Ref(ref);
    if (addr) {
      bdrGrid[`${addr.r + 1}:${addr.c}`] = borderPair;
    }
  }

  // Extract mergeCells as backup to SheetJS !merges
  const merges: Array<{ s: { r: number; c: number }; e: { r: number; c: number } }> = [];
  const mergeEls = Array.from(wsDoc.getElementsByTagNameNS('*', 'mergeCell'));
  for (const mEl of mergeEls) {
    const mRef = getAttrByLocalName(mEl, 'ref');
    if (!mRef) continue;
    const [startRef, endRef] = mRef.split(':');
    const s = parseA1Ref(startRef);
    const e = parseA1Ref(endRef || startRef);
    if (s && e) merges.push({ s, e });
  }

  return { bdrGrid, merges };
}

async function loadSheetJsWorkbook(
  buffer: ArrayBuffer,
  fileName: string,
  options?: { bookSheets?: boolean }
): Promise<{
  XLSX: typeof import('xlsx');
  wb: WorkBook;
  isZip: boolean;
  isCsv: boolean;
}> {
  const { bytes, isZip, isCsv } = validateFileBasics(buffer, fileName);
  const XLSX = await import('xlsx');
  try {
    const wb = XLSX.read(bytes, {
      type: 'array',
      raw: isCsv,
      cellDates: false,
      cellNF: true,
      cellText: true,
      cellStyles: false,
      UTC: true,
      bookSheets: options?.bookSheets ?? false,
    });
    if (!wb || !wb.SheetNames || wb.SheetNames.length === 0) {
      throw new Error(`Tidak ditemukan sheet jadwal di dalam file "${fileName}".`);
    }
    return { XLSX, wb, isZip, isCsv };
  } catch (err) {
    throw mapReadError(err, fileName);
  }
}

function getVisibleSheets(wb: WorkBook): string[] {
  const metaList = wb.Workbook?.Sheets ?? [];
  const visible = wb.SheetNames.filter((_, idx) => {
    const hidden = metaList[idx]?.Hidden ?? 0;
    return hidden === 0;
  });
  return visible;
}

export async function inspectExcelSheets(
  buffer: ArrayBuffer,
  fileName: string
): Promise<{ sheets: string[]; autoSelectedSheet: string | null }> {
  // Note: do NOT pass bookSheets:true here because Workbook.Sheets visibility metadata requires reading workbook metadata
  const { wb } = await loadSheetJsWorkbook(buffer, fileName);
  const visibleSheets = getVisibleSheets(wb);

  if (visibleSheets.length === 0) {
    throw new Error(`Semua sheet di dalam file "${fileName}" tersembunyi atau kosong.`);
  }

  const internisSheet = visibleSheets.find((s) => s.toLowerCase().includes('internis'));
  if (internisSheet) {
    return { sheets: visibleSheets, autoSelectedSheet: internisSheet };
  }

  if (visibleSheets.length === 1) {
    return { sheets: visibleSheets, autoSelectedSheet: visibleSheets[0] };
  }

  return { sheets: visibleSheets, autoSelectedSheet: null };
}

function readCellText(cell: CellObject | undefined): string {
  if (!cell || cell.t === 'e' || cell.t === 'z') return '';
  if (cell.v === undefined || cell.v === null) return '';
  if (cell.t === 'b') return '';
  if (cell.t === 'n') {
    return typeof cell.w === 'string' && cell.w.trim() ? cell.w.trim() : String(cell.v).trim();
  }
  return String(cell.v).trim();
}

function segmentBlocks(
  scheduleStartRow: number,
  scheduleEndRow: number,
  bdrGrid: Record<string, [string | null, string | null]>,
  mergesColB: Array<{ sRow: number; eRow: number }>,
  mergesColA: Array<{ sRow: number; eRow: number }>,
  grid: Record<string, string>,
  dayTemplateCols: number[],
  dateColIndices: number[]
): Array<[number, number]> {
  const hasBorders = Object.keys(bdrGrid).length > 0;
  const blocks: Array<[number, number]> = [];

  if (hasBorders) {
    let currStart = scheduleStartRow;
    for (let r = scheduleStartRow; r <= scheduleEndRow; r += 1) {
      const [topB, botB] = bdrGrid[`${r}:1`] || [null, null];
      const [topA] = bdrGrid[`${r}:0`] || [null, null];
      if (r > currStart && (topB || topA)) {
        blocks.push([currStart, r - 1]);
        currStart = r;
      }
      if (botB) {
        blocks.push([currStart, r]);
        currStart = r + 1;
      }
    }
    if (currStart <= scheduleEndRow) {
      blocks.push([currStart, scheduleEndRow]);
    }
    if (blocks.length > 1) return blocks;
  }

  // Smart fallback for borderless .xlsx, .xls (BIFF8), .ods, and .csv
  blocks.length = 0;
  const inSpan = (spans: Array<{ sRow: number; eRow: number }>, row: number) =>
    spans.find((m) => row >= m.sRow && row <= m.eRow);

  let currStart = scheduleStartRow;
  let blockHasDoctor = false;
  let blockHasNurse = false;

  const isRowEmpty = (r: number) => {
    if (grid[`${r}:0`]) return false;
    for (const c of dayTemplateCols) {
      if (grid[`${r}:${c}`]) return false;
    }
    for (const c of dateColIndices) {
      if (grid[`${r}:${c}`]) return false;
    }
    return true;
  };

  for (let r = scheduleStartRow; r <= scheduleEndRow; r += 1) {
    if (isRowEmpty(r)) {
      if (r > currStart) {
        blocks.push([currStart, r - 1]);
      }
      currStart = r + 1;
      blockHasDoctor = false;
      blockHasNurse = false;
      continue;
    }

    const rowInduk = grid[`${r}:0`];
    const rowDayTexts = dayTemplateCols.map((c) => grid[`${r}:${c}`] || '').filter(Boolean);
    const rowHasDoctor = rowDayTexts.some((txt) =>
      DOCTOR_LINE_REGEX.test(normalizeDoctorTypos(txt))
    );
    const rowDateTexts = dateColIndices.map((c) => grid[`${r}:${c}`] || '').filter(Boolean);
    const rowHasNurseCandidate = rowDateTexts.some((txt) => {
      const t = extractTimeNote(txt);
      return !(t && !t.remaining) && !LEAVE_ENTRY_REGEX.test(txt);
    });

    const prevMergeB = inSpan(mergesColB, r - 1);
    const prevMergeA = inSpan(mergesColA, r - 1);
    const insidePrevMerge =
      (prevMergeB && r <= prevMergeB.eRow) || (prevMergeA && r <= prevMergeA.eRow);

    if (
      r > currStart &&
      !insidePrevMerge &&
      (rowInduk || (blockHasDoctor && blockHasNurse && rowHasDoctor))
    ) {
      blocks.push([currStart, r - 1]);
      currStart = r;
      blockHasDoctor = false;
      blockHasNurse = false;
    }

    if (rowHasDoctor) blockHasDoctor = true;
    if (rowHasNurseCandidate) blockHasNurse = true;
  }

  if (currStart <= scheduleEndRow) {
    blocks.push([currStart, scheduleEndRow]);
  }

  return blocks;
}

export async function parseInternisExcelBuffer(
  buffer: ArrayBuffer,
  fileName: string,
  options?: { sheetName?: string }
): Promise<ParsedScheduleBook> {
  const { XLSX, wb, isZip } = await loadSheetJsWorkbook(buffer, fileName);
  const visibleSheets = getVisibleSheets(wb);
  if (visibleSheets.length === 0) {
    throw new Error(`Tidak ditemukan sheet jadwal yang terlihat di dalam file "${fileName}".`);
  }

  const targetSheetName =
    options?.sheetName && wb.SheetNames.includes(options.sheetName)
      ? options.sheetName
      : visibleSheets.find((s) => s.toLowerCase().includes('internis')) || visibleSheets[0];

  const ws: WorkSheet | undefined = wb.Sheets[targetSheetName];
  if (!ws || !ws['!ref']) {
    throw new Error(`Sheet "${targetSheetName}" di dalam file "${fileName}" kosong.`);
  }

  const date1904 = Boolean(wb.Workbook?.WBProps?.date1904);

  // For OOXML ZIP workbooks (.xlsx / .xlsm), extract borders & mergeCells safely via JSZip + DOMParser
  let layoutMeta: XlsxLayoutMeta = { bdrGrid: {}, merges: [] };
  if (isZip) {
    try {
      layoutMeta = await extractXlsxBordersAndMerges(buffer, targetSheetName);
    } catch (err) {
      if (err instanceof Error && /25 MB/.test(err.message)) {
        throw err;
      }
      layoutMeta = { bdrGrid: {}, merges: [] };
    }
  }

  const range: Range = XLSX.utils.decode_range(ws['!ref']);
  const maxRow = range.e.r + 1;
  const maxCol = range.e.c;

  // Build normalized 1-indexed row : 0-indexed col text grid
  const grid: Record<string, string> = {};
  for (let r0 = range.s.r; r0 <= range.e.r; r0 += 1) {
    for (let c0 = range.s.c; c0 <= range.e.c; c0 += 1) {
      const addr = XLSX.utils.encode_cell({ r: r0, c: c0 });
      const txt = readCellText(ws[addr] as CellObject | undefined);
      if (txt) {
        grid[`${r0 + 1}:${c0}`] = txt;
      }
    }
  }

  // Merge SheetJS !merges with XML mergeCells
  const allMerges: Array<{ s: { r: number; c: number }; e: { r: number; c: number } }> = [
    ...(ws['!merges'] ?? []),
    ...layoutMeta.merges,
  ];
  const mergesColB: Array<{ sRow: number; eRow: number }> = [];
  const mergesColA: Array<{ sRow: number; eRow: number }> = [];
  for (const m of allMerges) {
    const topVal = grid[`${m.s.r + 1}:${m.s.c}`];
    // Propagate Column A (Shift Induk) & header merges cleanly without duplicating nurse names inside blocks
    if (m.s.c === 0 && m.e.c === 0 && topVal) {
      if (m.e.r > m.s.r) {
        mergesColA.push({ sRow: m.s.r + 1, eRow: m.e.r + 1 });
      }
      for (let r0 = m.s.r + 1; r0 <= m.e.r; r0 += 1) {
        if (!grid[`${r0 + 1}:0`]) grid[`${r0 + 1}:0`] = topVal;
      }
    }
    if (m.s.c <= 1 && m.e.c >= 1 && m.e.r > m.s.r) {
      mergesColB.push({ sRow: m.s.r + 1, eRow: m.e.r + 1 });
    }
  }

  // Scan rows 1..15 dynamically to find the schedule date header row
  const scanLimit = Math.min(maxRow, 15);
  let bestDateRow = -1;
  let bestDateColumns: Array<{
    colIdx: number;
    dateISO: string;
    dayOfWeek: number;
    dayNameID: string;
  }> = [];

  for (let r = 1; r <= scanLimit; r += 1) {
    const candidates: Array<{
      colIdx: number;
      dateISO: string;
      dayOfWeek: number;
      dayNameID: string;
    }> = [];
    for (let c0 = 0; c0 <= maxCol; c0 += 1) {
      const addr = XLSX.utils.encode_cell({ r: r - 1, c: c0 });
      const cell = ws[addr] as CellObject | undefined;
      const parsedDate = parseCellDate(cell, date1904);
      if (parsedDate) {
        candidates.push({ colIdx: c0, ...parsedDate });
      }
    }
    if (candidates.length > bestDateColumns.length) {
      bestDateRow = r;
      bestDateColumns = candidates;
    }
  }

  if (bestDateRow < 0 || bestDateColumns.length === 0) {
    throw new Error(
      `File "${fileName}" tidak memiliki kolom tanggal jadwal yang valid pada baris 1–15 di sheet "${targetSheetName}".`
    );
  }

  // Build monthLabel from rows above the date header (fallback fileName)
  let monthLabel = '';
  for (let r = 1; r < bestDateRow; r += 1) {
    const rowText = [0, 1, 2]
      .map((c) => grid[`${r}:${c}`] || '')
      .find((t) => t.trim().length > 0);
    if (rowText) {
      monthLabel = rowText.trim();
      break;
    }
  }
  if (!monthLabel) {
    monthLabel = fileName.replace(/\.(?:xlsx|xls|xlsm|ods|csv)$/i, '');
  }

  // Filter stale leftover off-month template columns while preserving multi-month titles
  const activeDateColumns = filterStaleOffMonthColumns(bestDateColumns, monthLabel);
  const firstDateColIdx = Math.min(...activeDateColumns.map((d) => d.colIdx));

  // Dynamically detect weekday template columns (Senin–Sabtu) before the first date column
  const dayColMap: Record<number, number> = {};
  for (let c0 = 0; c0 < firstDateColIdx; c0 += 1) {
    const hdr = (grid[`${bestDateRow}:${c0}`] || '').trim();
    for (const entry of WEEKDAY_HEADER_MAP) {
      if (entry.pattern.test(hdr)) {
        dayColMap[entry.dayOfWeek] = c0;
        break;
      }
    }
  }
  if (Object.keys(dayColMap).length === 0 && firstDateColIdx >= 7) {
    Object.assign(dayColMap, DEFAULT_DAY_COL_MAP);
  }
  const dayTemplateCols = Array.from(new Set(Object.values(dayColMap)));
  const dateColIndices = activeDateColumns.map((d) => d.colIdx);

  // Determine where schedule rows end and footer (leaves/notes/PIC) begins
  const scheduleStartRow = bestDateRow + 1;
  let scheduleEndRow = maxRow;
  const leaveRows: number[] = [];

  for (let r = scheduleStartRow; r <= maxRow; r += 1) {
    const colA = grid[`${r}:0`] || '';
    const colB = grid[`${r}:1`] || '';
    const isFooterMarker =
      /^(?:NB:|Semarang,|PENCEGAHAN|CATATAN|KETERANGAN|LIST\s+PIC|PIC\s+BULANAN)/i.test(colB) ||
      /^(?:NB:|Semarang,|PENCEGAHAN|CUTI|LIST\s+PIC)/i.test(colA);

    let hasLeaveEntryInRow = false;
    for (const dCol of dateColIndices) {
      const txt = grid[`${r}:${dCol}`];
      if (!txt || LEAVE_ROW_IGNORE_REGEX.test(txt)) continue;
      if (LEAVE_ENTRY_REGEX.test(txt)) {
        hasLeaveEntryInRow = true;
        break;
      }
    }

    if (hasLeaveEntryInRow) {
      leaveRows.push(r);
      if (scheduleEndRow === maxRow && r > scheduleStartRow) {
        scheduleEndRow = r - 1;
      }
      continue;
    }

    if (isFooterMarker && scheduleEndRow === maxRow && r > scheduleStartRow) {
      scheduleEndRow = r - 1;
    }
  }

  if (scheduleEndRow < scheduleStartRow) {
    scheduleEndRow = maxRow;
  }

  const blocks = segmentBlocks(
    scheduleStartRow,
    scheduleEndRow,
    layoutMeta.bdrGrid,
    mergesColB,
    mergesColA,
    grid,
    dayTemplateCols,
    dateColIndices
  );

  // Map Shift Induk (Column A) across scheduleStartRow..scheduleEndRow
  const shiftIndukByRow: Record<number, string> = {};
  let currentInduk = 'Jam 7';
  for (let r = scheduleStartRow; r <= scheduleEndRow; r += 1) {
    if (grid[`${r}:0`]) {
      currentInduk = grid[`${r}:0`];
    }
    shiftIndukByRow[r] = currentInduk;
  }

  const leaveRowSet = new Set(leaveRows);
  const dates: Record<string, DaySchedule> = {};
  const nurseSet = new Set<string>();
  const doctorSet = new Set<string>();

  for (const dColInfo of activeDateColumns) {
    const { colIdx, dateISO, dayOfWeek, dayNameID } = dColInfo;
    const isSunday = dayOfWeek === 0;
    const dayTemplateCol = dayColMap[dayOfWeek];

    const assignments: SlotAssignment[] = [];
    const sharedTasks: string[] = [];

    if (!isSunday && dayTemplateCol !== undefined) {
      blocks.forEach(([bStart, bEnd], blockIdx) => {
        const dateCells: string[] = [];
        const dayCells: string[] = [];
        for (let r = bStart; r <= bEnd; r += 1) {
          if (leaveRowSet.has(r)) continue;
          const dc = grid[`${r}:${colIdx}`];
          if (dc && !LEAVE_ROW_IGNORE_REGEX.test(dc) && !LEAVE_ENTRY_REGEX.test(dc)) {
            dateCells.push(dc);
          }
          if (grid[`${r}:${dayTemplateCol}`]) {
            dayCells.push(grid[`${r}:${dayTemplateCol}`]);
          }
        }

        if (dateCells.length === 0) return;

        const dateParsed = parseDateColumnBlock(dateCells);
        if (dateParsed.nurses.length === 0) return;

        const dayParsed = parseDayColumnBlock(dayCells);
        const shiftIndukRaw = shiftIndukByRow[bStart] || 'Jam 7';
        const prio3 = parseShiftIndukTime(shiftIndukRaw);

        const combinedDoctors = [...dayParsed.doctors, ...dateParsed.extraDoctors];
        combinedDoctors.forEach((d) => doctorSet.add(d));

        for (const nEntry of dateParsed.nurses) {
          if (nEntry.isAllAssistants) {
            sharedTasks.push(...dayParsed.tasks, ...combinedDoctors);
            continue;
          }

          nurseSet.add(nEntry.nurseName);

          let effectiveTime = prio3.formatted;
          let effectiveTimeMinutes = prio3.minutes;
          let prioritySource: TimePrioritySource = 'PRIO_3_SHIFT_INDUK';
          let priorityRawNote = prio3.displayNote;

          if (nEntry.inlineTime) {
            effectiveTime = nEntry.inlineTime.time;
            effectiveTimeMinutes = nEntry.inlineTime.minutes;
            prioritySource = 'PRIO_1_DATE_CELL';
            priorityRawNote = nEntry.inlineTime.rawNote;
          } else if (dateParsed.blockTimeNote) {
            effectiveTime = dateParsed.blockTimeNote.time;
            effectiveTimeMinutes = dateParsed.blockTimeNote.minutes;
            prioritySource = 'PRIO_1_DATE_CELL';
            priorityRawNote = dateParsed.blockTimeNote.rawNote;
          } else if (dayParsed.prio2Time) {
            effectiveTime = dayParsed.prio2Time.time;
            effectiveTimeMinutes = dayParsed.prio2Time.minutes;
            prioritySource = 'PRIO_2_DAY_COL';
            priorityRawNote = dayParsed.prio2Time.rawNote;
          }

          const period: ShiftPeriod = effectiveTimeMinutes < 11 * 60 ? 'PAGI' : 'SORE';
          const dateNoteParts = [...dateParsed.dateNotes];
          if (nEntry.inlineNote) dateNoteParts.push(nEntry.inlineNote);

          assignments.push({
            slotId: `${dateISO}_B${blockIdx + 1}_${bStart}-${bEnd}_${nEntry.nurseName}`,
            blockRows: [bStart, bEnd],
            shiftIndukRaw,
            effectiveTime,
            effectiveTimeMinutes,
            prioritySource,
            priorityRawNote,
            period,
            nurseName: nEntry.nurseName,
            dateNote: dateNoteParts.length > 0 ? dateNoteParts.join(', ') : undefined,
            doctors: combinedDoctors,
            tasks: dayParsed.tasks,
          });
        }
      });
    }

    // Extract Leave / Cuti / LP entries dynamically across detected leave rows + footer area
    const leaves: LeaveEntry[] = [];
    const seenLeaveKeys = new Set<string>();
    const scanLeaveStart = Math.max(scheduleStartRow, scheduleEndRow + 1);
    const leaveCandidates = new Set<number>(leaveRows);
    for (let r = scanLeaveStart; r <= maxRow; r += 1) {
      leaveCandidates.add(r);
    }

    for (const r of Array.from(leaveCandidates).sort((a, b) => a - b)) {
      const cellText = grid[`${r}:${colIdx}`];
      if (!cellText || LEAVE_ROW_IGNORE_REGEX.test(cellText)) continue;
      const m = cellText.match(LEAVE_ENTRY_REGEX);
      if (m) {
        const nName = normalizeNurseName(m[1]);
        const kind = m[2].toUpperCase().startsWith('CUTI') ? 'CUTI' : 'LP';
        const key = `${nName.toLowerCase()}__${kind}__${cellText.toLowerCase()}`;
        if (seenLeaveKeys.has(key)) continue;
        seenLeaveKeys.add(key);
        nurseSet.add(nName);
        leaves.push({
          nurseName: nName,
          rawText: cellText,
          type: kind,
        });
      }
    }

    dates[dateISO] = {
      dateISO,
      dayOfWeek,
      dayNameID,
      isSunday,
      assignments,
      sharedTasks: Array.from(new Set(sharedTasks)),
      leaves,
    };
  }

  // Extract Monthly PICs & Footer Notes dynamically below scheduleEndRow
  const monthlyPICs: MonthlyPICItem[] = [];
  const footerStart = scheduleEndRow + 1;
  let casePresentationNote = '';
  let handoverNote = '';
  let headOfUnit = '';

  for (let r = footerStart; r <= maxRow; r += 1) {
    const bVal = grid[`${r}:1`] || '';
    const cVal = grid[`${r}:2`] || '';
    const dVal = grid[`${r}:3`] || '';

    if (!casePresentationNote && /presentasi\s*kasus/i.test(`${bVal} ${cVal}`)) {
      casePresentationNote = bVal && cVal ? `${bVal}: ${cVal}` : bVal || cVal;
    }

    if (!handoverNote && /handover/i.test(bVal)) {
      handoverNote = bVal;
    }

    if (bVal.includes(':')) {
      const [catRaw, picRaw] = bVal.split(':').map((s) => s.trim());
      if (
        catRaw &&
        picRaw &&
        !/(?:^nb\b|^catatan\b|^presentasi\b|selasa dan rabu|semarang|handover|pencegahan|keterangan)/i.test(
          catRaw
        )
      ) {
        let dahliaPic: string | undefined;
        if (dVal.includes(':')) {
          dahliaPic = dVal.split(':')[1]?.trim();
        }
        monthlyPICs.push({
          category: catRaw,
          internisPic: picRaw,
          dahliaPic,
        });
      }
    }

    if (!headOfUnit) {
      for (let c0 = 0; c0 <= maxCol; c0 += 1) {
        const val = grid[`${r}:${c0}`] || '';
        if (/kepala\s*unit/i.test(val)) {
          const prevRowName = grid[`${r - 1}:${c0}`] || '';
          headOfUnit = prevRowName ? `${prevRowName} (${val})` : val;
          break;
        }
      }
    }
  }

  if (!casePresentationNote) {
    casePresentationNote = 'Selasa dan Rabu: Presentasi kasus siap jam 12.00 WIB';
  }
  if (!handoverNote) {
    handoverNote =
      'Setiap asisten bertanggung jawab dalam handover alkes dan obat-obatan di cluster pada setiap shiftnya.';
  }
  if (!headOfUnit) {
    headOfUnit = 'Kepala Unit Klinik';
  }

  // Keep Afiz first ONLY if actually present in the parsed schedule
  const sortedNurses = Array.from(nurseSet).sort((a, b) => {
    if (a.toLowerCase() === 'afiz') return -1;
    if (b.toLowerCase() === 'afiz') return 1;
    return a.localeCompare(b, 'id');
  });

  return {
    sourceFiles: [fileName],
    monthLabel,
    dates,
    allNurses: sortedNurses,
    allDoctors: Array.from(doctorSet).sort((a, b) => a.localeCompare(b, 'id')),
    monthlyPICs,
    casePresentationNote,
    handoverNote,
    headOfUnit,
  };
}

export function applySwapsToDayAssignments(
  assignments: SlotAssignment[],
  dateISO: string,
  swaps: SwapOverride[] = []
): SlotAssignment[] {
  const daySwaps = swaps.filter((s) => s.dateISO === dateISO);
  if (daySwaps.length === 0) return assignments;

  return assignments.map((slot) => {
    let updated = { ...slot };
    for (const sw of daySwaps) {
      if (updated.slotId === sw.slotId && updated.nurseName === sw.fromNurse) {
        updated = {
          ...updated,
          nurseName: sw.toNurse,
          swappedFrom: sw.fromNurse,
        };
      } else if (
        sw.targetSlotId &&
        updated.slotId === sw.targetSlotId &&
        updated.nurseName === sw.toNurse
      ) {
        updated = {
          ...updated,
          nurseName: sw.fromNurse,
          swappedFrom: sw.toNurse,
        };
      }
    }
    return updated;
  });
}

export function getNurseDayView(
  book: ParsedScheduleBook,
  dateISO: string,
  nurseName: string,
  swaps: SwapOverride[] = []
): NurseDaySummary {
  const day = book.dates[dateISO];
  if (!day) {
    return {
      dateISO,
      dayNameID: '',
      isSunday: false,
      nurseName,
      status: 'LIBUR_OFF',
      slots: [],
      sharedTasks: [],
      isCasePresentationDay: false,
    };
  }

  const effectiveAssignments = applySwapsToDayAssignments(day.assignments, dateISO, swaps);
  const nurseSlots = effectiveAssignments
    .filter(
      (a) =>
        a.nurseName.toLowerCase() === nurseName.toLowerCase() && !a.isAllAssistants
    )
    .sort((a, b) => a.effectiveTimeMinutes - b.effectiveTimeMinutes);

  const leaveEntry = day.leaves.find(
    (l) => l.nurseName.toLowerCase() === nurseName.toLowerCase()
  );

  let status: DailyStatus = 'LIBUR_OFF';
  if (nurseSlots.length >= 2) {
    status = 'LEMBUR_2_SLOT';
  } else if (nurseSlots.length === 1) {
    status = nurseSlots[0].period === 'PAGI' ? 'REGULER_PAGI' : 'REGULER_SORE';
  } else if (leaveEntry) {
    status = 'CUTI_LP';
  }

  const isCasePresentationDay = day.dayOfWeek === 2 || day.dayOfWeek === 3;

  return {
    dateISO,
    dayNameID: day.dayNameID,
    isSunday: day.isSunday,
    nurseName,
    status,
    slots: nurseSlots,
    leaveEntry,
    sharedTasks: day.sharedTasks,
    isCasePresentationDay,
  };
}

export function formatSwapWhatsAppText(
  book: ParsedScheduleBook,
  sw: SwapOverride
): string {
  const swDay = book.dates[sw.dateISO];
  const slotObj = swDay?.assignments.find((a) => a.slotId === sw.slotId);
  const docList = slotObj?.doctors.join(', ') || 'Tugas Operasional Klinik';
  const timeStr = slotObj?.effectiveTime || '-';

  return [
    `*PENGAJUAN / SIMULASI TUKAR SLOT Sheyla*`,
    `Tanggal: *${swDay?.dayNameID || ''}, ${sw.dateISO}*`,
    `Asisten Awal: *${sw.fromNurse}*`,
    `Digantikan Oleh: *${sw.toNurse}*`,
    `Jam Masuk Slot: *${timeStr} WIB*`,
    `Dokter / Tugas: *${docList}*`,
    sw.note ? `Catatan: ${sw.note}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}
