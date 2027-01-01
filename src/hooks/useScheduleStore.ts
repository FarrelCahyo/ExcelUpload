import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ActiveScheduleState,
  DayOffCountdown,
  ParsedScheduleBook,
  PendingSheetSelection,
  StoreNotice,
  SwapOverride,
} from '../types/schedule';
import {
  getNurseDayView,
  inspectExcelSheets,
  MAX_EXCEL_FILE_BYTES,
  parseInternisExcelBuffer,
} from '../utils/excelParser';
import { getLocalTodayISO, MONTH_SHORT_ID } from '../utils/dateFormat';

export { getLocalTodayISO };

export type BerryTab = 'HARI_INI' | 'CEK_DOKTER' | 'INTIP_PERAWAT' | 'UPLOAD_PIC';

export const STORAGE_KEY_ACTIVE_V2 = 'sheyla_active_schedule_v2';
export const STORAGE_KEY_RECENT_PEEK = 'sheyla_recent_peek_nurses_v2';
const STORAGE_KEY_SWAPS_V2 = 'sheyla_swaps_v2';
const STORAGE_KEY_NURSE_V2 = 'sheyla_selected_nurse_v2';

function makeNotice(
  type: StoreNotice['type'],
  message: string
): StoreNotice {
  return {
    id: `notice_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    message,
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidActiveScheduleState(value: unknown): value is ActiveScheduleState {
  if (!isPlainObject(value)) return false;
  if (typeof value.fileName !== 'string' || typeof value.uploadedAt !== 'string') {
    return false;
  }
  if (
    !isPlainObject(value.dateRange) ||
    typeof value.dateRange.start !== 'string' ||
    typeof value.dateRange.end !== 'string'
  ) {
    return false;
  }
  const book = value.book;
  if (!isPlainObject(book)) return false;
  if (!isPlainObject(book.dates)) return false;
  if (
    !Array.isArray(book.allNurses) ||
    !Array.isArray(book.allDoctors) ||
    !Array.isArray(book.monthlyPICs) ||
    !Array.isArray(book.sourceFiles)
  ) {
    return false;
  }
  return true;
}

function isValidSwapArray(value: unknown): value is SwapOverride[] {
  if (!Array.isArray(value)) return false;
  return value.every(
    (item) =>
      isPlainObject(item) &&
      typeof item.id === 'string' &&
      typeof item.dateISO === 'string' &&
      typeof item.slotId === 'string' &&
      typeof item.fromNurse === 'string' &&
      typeof item.toNurse === 'string' &&
      typeof item.createdAt === 'string'
  );
}

function pickDefaultPeekNurse(book: ParsedScheduleBook | null, current = ''): string {
  if (!book || book.allNurses.length === 0) return current;
  if (
    current &&
    current.toLowerCase() !== 'afiz' &&
    book.allNurses.some((n) => n.toLowerCase() === current.toLowerCase())
  ) {
    return current;
  }
  return (
    book.allNurses.find((n) => n.toLowerCase() !== 'afiz') ||
    book.allNurses[0] ||
    ''
  );
}

function isQuotaError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return /quota|storage|exceed/i.test(err.name) || /quota|storage/i.test(err.message);
}

/**
 * Selects today's date if present in the parsed book; otherwise returns the first date in the file.
 */
export function resolveInitialDate(
  book: ParsedScheduleBook | null,
  todayISO: string = getLocalTodayISO()
): string {
  if (!book) return '';
  const allDates = Object.keys(book.dates).sort();
  if (allDates.length === 0) return '';

  if (book.dates[todayISO]) {
    return todayISO;
  }

  return allDates[0];
}

export function computeDateRange(book: ParsedScheduleBook): { start: string; end: string } {
  const allDates = Object.keys(book.dates).sort();
  if (allDates.length === 0) return { start: '', end: '' };
  return { start: allDates[0], end: allDates[allDates.length - 1] };
}

export function formatPeriodBadge(active: ActiveScheduleState | null): string {
  if (!active) return '';
  const { start, end } = active.dateRange;
  const cleanName = active.fileName
    .replace(/\.(?:xlsx|xls|xlsm|ods|csv)$/i, '')
    .replace(/\s*\(\d+\)\s*$/, '')
    .trim();
  if (!start || !end) return cleanName;

  const [, sm, sd] = start.split('-');
  const [, em, ed] = end.split('-');
  const startDay = parseInt(sd, 10);
  const endDay = parseInt(ed, 10);
  const startMon = MONTH_SHORT_ID[parseInt(sm, 10) - 1] || '';
  const endMon = MONTH_SHORT_ID[parseInt(em, 10) - 1] || '';
  const rangeStr =
    sm === em ? `${startDay}–${endDay} ${endMon}` : `${startDay} ${startMon}–${endDay} ${endMon}`;
  return `${cleanName} · ${rangeStr}`;
}

export function getNextDayOffCountdown(
  book: ParsedScheduleBook,
  nurseName: string,
  currentDate: string,
  swaps: SwapOverride[] = []
): DayOffCountdown | null {
  if (!currentDate || !book.dates[currentDate]) return null;
  const currentView = getNurseDayView(book, currentDate, nurseName, swaps);
  if (currentView.status === 'CUTI_LP' || currentView.status === 'LIBUR_OFF') {
    return {
      days: 0,
      targetDate: currentDate,
      label: currentView.status === 'CUTI_LP' ? 'Sedang Cuti / LP' : 'Hari ini libur!',
      isTodayOff: true,
    };
  }

  const allDates = Object.keys(book.dates).sort().filter((d) => d > currentDate);
  let targetDate = allDates.find(
    (d) => getNurseDayView(book, d, nurseName, swaps).status === 'CUTI_LP'
  );
  if (!targetDate) {
    targetDate = allDates.find(
      (d) => getNurseDayView(book, d, nurseName, swaps).status === 'LIBUR_OFF'
    );
  }
  if (!targetDate) return null;

  const [cy, cm, cd] = currentDate.split('-').map(Number);
  const [ty, tm, td] = targetDate.split('-').map(Number);
  const diffDays = Math.max(
    1,
    Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(cy, cm - 1, cd)) / 86400000)
  );
  return {
    days: diffDays,
    targetDate,
    label: `${diffDays} hari lagi libur`,
    isTodayOff: false,
  };
}

export function useScheduleStore() {
  const [notice, setNotice] = useState<StoreNotice | null>(null);

  const [activeSchedule, setActiveSchedule] = useState<ActiveScheduleState | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ACTIVE_V2);
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      if (!isValidActiveScheduleState(parsed)) {
        localStorage.removeItem(STORAGE_KEY_ACTIVE_V2);
        return null;
      }
      return parsed;
    } catch {
      try {
        localStorage.removeItem(STORAGE_KEY_ACTIVE_V2);
      } catch {
        // ignore cleanup error
      }
      return null;
    }
  });

  const [swaps, setSwaps] = useState<SwapOverride[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SWAPS_V2);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!isValidSwapArray(parsed)) {
        localStorage.removeItem(STORAGE_KEY_SWAPS_V2);
        return [];
      }
      return parsed;
    } catch {
      try {
        localStorage.removeItem(STORAGE_KEY_SWAPS_V2);
      } catch {
        // ignore cleanup error
      }
      return [];
    }
  });

  const [selectedNurse, setSelectedNurseState] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_NURSE_V2) || '';
      if (saved && saved.toLowerCase() !== 'afiz') {
        return saved;
      }
    } catch {
      // ignore storage read error
    }
    return '';
  });

  const [pendingSheetChoice, setPendingSheetChoice] = useState<PendingSheetSelection | null>(null);

  const book = activeSchedule?.book ?? null;
  const [selectedDate, setSelectedDate] = useState<string>(() => resolveInitialDate(book));
  const [activeTab, setActiveTab] = useState<BerryTab>('HARI_INI');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const dismissNotice = useCallback(() => setNotice(null), []);

  useEffect(() => {
    if (book && (!selectedDate || !book.dates[selectedDate])) {
      setSelectedDate(resolveInitialDate(book));
    }
  }, [book, selectedDate]);

  useEffect(() => {
    if (!book) return;
    const fallback = pickDefaultPeekNurse(book, selectedNurse);
    if (fallback && fallback !== selectedNurse) {
      setSelectedNurseState(fallback);
    }
  }, [book, selectedNurse]);

  const setSelectedNurse = useCallback((nurse: string) => {
    setSelectedNurseState(nurse);
    try {
      localStorage.setItem(STORAGE_KEY_NURSE_V2, nurse);
    } catch (err) {
      if (isQuotaError(err)) {
        setNotice(
          makeNotice(
            'warning',
            'Penyimpanan browser penuh. Pilihan perawat hanya aktif sementara di sesi ini.'
          )
        );
      }
    }
  }, []);

  const finalizeParsedBook = useCallback(
    (
      parsed: ParsedScheduleBook,
      fileName: string,
      multiFileWarning?: string
    ) => {
      const nextState: ActiveScheduleState = {
        fileName,
        uploadedAt: new Date().toISOString(),
        dateRange: computeDateRange(parsed),
        book: parsed,
      };
      const dayCount = Object.keys(parsed.dates).length;

      setActiveSchedule(nextState);
      setSwaps([]);
      setSelectedDate(resolveInitialDate(parsed));
      setSelectedNurseState((prev) => pickDefaultPeekNurse(parsed, prev));
      setActiveTab('HARI_INI');
      setPendingSheetChoice(null);

      let storageWarning = '';
      try {
        localStorage.setItem(STORAGE_KEY_ACTIVE_V2, JSON.stringify(nextState));
        localStorage.removeItem(STORAGE_KEY_SWAPS_V2);
      } catch (err) {
        storageWarning = isQuotaError(err)
          ? 'Penyimpanan HP hampir penuh — jadwal aktif di sesi ini namun tidak tersimpan permanen saat reload.'
          : 'Jadwal aktif di sesi ini namun gagal disimpan ke penyimpanan browser.';
      }

      if (storageWarning) {
        setNotice(
          makeNotice(
            'warning',
            multiFileWarning ? `${multiFileWarning} ${storageWarning}` : storageWarning
          )
        );
      } else if (multiFileWarning) {
        setNotice(
          makeNotice(
            'warning',
            `${multiFileWarning} Jadwal "${fileName}" aktif (${dayCount} hari).`
          )
        );
      } else {
        setNotice(
          makeNotice('success', `Jadwal "${fileName}" aktif (${dayCount} hari).`)
        );
      }
    },
    []
  );

  /**
   * 1 File = 1 Jadwal Aktif (Replace Mode, tanpa merge).
   */
  const uploadFile = useCallback(
    async (input: File | FileList | File[]) => {
      const files = input instanceof File ? [input] : Array.from(input);
      const file = files[0];
      if (!file) return;

      const multiFileWarning =
        files.length > 1
          ? `Hanya 1 file dipakai (mode ganti aktif); file lain diabaikan.`
          : undefined;

      if (file.size > MAX_EXCEL_FILE_BYTES) {
        const msg = `Ukuran file "${file.name}" melebihi batas maksimal 10 MB.`;
        setError(msg);
        setNotice(makeNotice('error', msg));
        return;
      }

      setIsLoading(true);
      setError(null);
      setPendingSheetChoice(null);
      try {
        const buf = await file.arrayBuffer();
        const inspected = await inspectExcelSheets(buf, file.name);
        if (inspected.autoSelectedSheet === null) {
          setPendingSheetChoice({
            fileName: file.name,
            fileSize: file.size,
            sheets: inspected.sheets,
            buffer: buf,
          });
          setNotice(
            makeNotice(
              'info',
              multiFileWarning
                ? `${multiFileWarning} Ditemukan ${inspected.sheets.length} sheet di "${file.name}". Pilih sheet jadwal.`
                : `Ditemukan ${inspected.sheets.length} sheet di "${file.name}". Pilih sheet jadwal.`
            )
          );
          return;
        }

        const parsed = await parseInternisExcelBuffer(buf, file.name, {
          sheetName: inspected.autoSelectedSheet,
        });
        finalizeParsedBook(parsed, file.name, multiFileWarning);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal membaca file spreadsheet. Format didukung: .xlsx, .xls, .xlsm, .ods, .csv.';
        setError(msg);
        setNotice(makeNotice('error', msg));
      } finally {
        setIsLoading(false);
      }
    },
    [finalizeParsedBook]
  );

  const confirmSheetChoice = useCallback(
    async (sheetName: string) => {
      if (!pendingSheetChoice) return;
      const { buffer, fileName } = pendingSheetChoice;
      setIsLoading(true);
      setError(null);
      try {
        const parsed = await parseInternisExcelBuffer(buffer, fileName, { sheetName });
        finalizeParsedBook(parsed, fileName);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : `Gagal membaca sheet "${sheetName}" dari "${fileName}".`;
        setError(msg);
        setNotice(makeNotice('error', msg));
      } finally {
        setIsLoading(false);
      }
    },
    [pendingSheetChoice, finalizeParsedBook]
  );

  const cancelSheetChoice = useCallback(() => {
    setPendingSheetChoice(null);
    setNotice(null);
  }, []);

  const addSwap = useCallback((swap: Omit<SwapOverride, 'id' | 'createdAt'>) => {
    const newSwap: SwapOverride = {
      ...swap,
      id: `swap_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    setSwaps((prev) => {
      const updated = [...prev, newSwap];
      try {
        localStorage.setItem(STORAGE_KEY_SWAPS_V2, JSON.stringify(updated));
      } catch {
        setNotice(
          makeNotice(
            'warning',
            'Simulasi tukar diterapkan di sesi ini, tetapi gagal disimpan ke penyimpanan browser.'
          )
        );
      }
      return updated;
    });
  }, []);

  const removeSwap = useCallback((swapId: string) => {
    setSwaps((prev) => {
      const updated = prev.filter((s) => s.id !== swapId);
      try {
        localStorage.setItem(STORAGE_KEY_SWAPS_V2, JSON.stringify(updated));
      } catch {
        setNotice(
          makeNotice('warning', 'Perubahan simulasi tukar gagal disimpan ke penyimpanan browser.')
        );
      }
      return updated;
    });
  }, []);

  const clearSwaps = useCallback(() => {
    setSwaps([]);
    try {
      localStorage.removeItem(STORAGE_KEY_SWAPS_V2);
    } catch {
      // ignore
    }
  }, []);

  const clearSchedule = useCallback(() => {
    setActiveSchedule(null);
    setSwaps([]);
    setSelectedDate('');
    setPendingSheetChoice(null);
    setError(null);
    try {
      localStorage.removeItem(STORAGE_KEY_ACTIVE_V2);
      localStorage.removeItem(STORAGE_KEY_SWAPS_V2);
    } catch {
      // ignore
    }
    setNotice(makeNotice('info', 'Jadwal aktif telah dihapus dari perangkat.'));
  }, []);

  const periodBadge = useMemo(() => formatPeriodBadge(activeSchedule), [activeSchedule]);

  return {
    activeSchedule,
    book,
    periodBadge,
    selectedDate,
    setSelectedDate,
    selectedNurse,
    setSelectedNurse,
    activeTab,
    setActiveTab,
    swaps,
    addSwap,
    removeSwap,
    clearSwaps,
    uploadFile,
    uploadFiles: uploadFile,
    clearSchedule,
    isLoading,
    error,
    setError,
    notice,
    dismissNotice,
    pendingSheetChoice,
    confirmSheetChoice,
    cancelSheetChoice,
  };
}
