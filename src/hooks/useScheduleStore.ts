import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ActiveScheduleState,
  DayOffCountdown,
  ParsedScheduleBook,
  SwapOverride,
} from '../types/schedule';
import { getNurseDayView, parseInternisExcelBuffer } from '../utils/excelParser';

export type BerryTab = 'HARI_INI' | 'CEK_DOKTER' | 'INTIP_PERAWAT' | 'UPLOAD_PIC';

export const STORAGE_KEY_ACTIVE_V2 = 'sheyla_active_schedule_v2';
const STORAGE_KEY_SWAPS_V2 = 'sheyla_swaps_v2';
const STORAGE_KEY_NURSE_V2 = 'sheyla_selected_nurse_v2';

const MONTH_SHORT_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

export function getLocalTodayISO(now: Date = new Date()): string {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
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
  const cleanName = active.fileName.replace(/\.xlsx?$/i, '').replace(/\s*\(\d+\)\s*$/, '').trim();
  if (!start || !end) return cleanName;

  const [, sm, sd] = start.split('-');
  const [, em, ed] = end.split('-');
  const startDay = parseInt(sd, 10);
  const endDay = parseInt(ed, 10);
  const startMon = MONTH_SHORT_ID[parseInt(sm, 10) - 1] || '';
  const endMon = MONTH_SHORT_ID[parseInt(em, 10) - 1] || '';
  const rangeStr = sm === em ? `${startDay}–${endDay} ${endMon}` : `${startDay} ${startMon}–${endDay} ${endMon}`;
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
  const [activeSchedule, setActiveSchedule] = useState<ActiveScheduleState | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ACTIVE_V2);
      return saved ? (JSON.parse(saved) as ActiveScheduleState) : null;
    } catch {
      return null;
    }
  });

  const [swaps, setSwaps] = useState<SwapOverride[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SWAPS_V2);
      return saved ? (JSON.parse(saved) as SwapOverride[]) : [];
    } catch {
      return [];
    }
  });

  const [selectedNurse, setSelectedNurseState] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_NURSE_V2);
      return saved && saved.toLowerCase() !== 'afiz' ? saved : 'Lulut';
    } catch {
      return 'Lulut';
    }
  });

  const book = activeSchedule?.book ?? null;
  const [selectedDate, setSelectedDate] = useState<string>(() => resolveInitialDate(book));
  const [activeTab, setActiveTab] = useState<BerryTab>('HARI_INI');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (book && (!selectedDate || !book.dates[selectedDate])) {
      setSelectedDate(resolveInitialDate(book));
    }
  }, [book, selectedDate]);

  const setSelectedNurse = useCallback((nurse: string) => {
    setSelectedNurseState(nurse);
    try {
      localStorage.setItem(STORAGE_KEY_NURSE_V2, nurse);
    } catch {
      // ignore storage quota errors
    }
  }, []);

  /**
   * 1 File = 1 Jadwal Aktif (Replace Mode, tanpa merge).
   */
  const uploadFile = useCallback(async (input: File | FileList | File[]) => {
    const file = input instanceof File ? input : Array.from(input)[0];
    if (!file) return;

    setIsLoading(true);
    setError(null);
    try {
      const buf = await file.arrayBuffer();
      const parsed = await parseInternisExcelBuffer(buf, file.name);
      const nextState: ActiveScheduleState = {
        fileName: file.name,
        uploadedAt: new Date().toISOString(),
        dateRange: computeDateRange(parsed),
        book: parsed,
      };

      setActiveSchedule(nextState);
      setSwaps([]);
      setSelectedDate(resolveInitialDate(parsed));
      setActiveTab('HARI_INI');

      try {
        localStorage.setItem(STORAGE_KEY_ACTIVE_V2, JSON.stringify(nextState));
        localStorage.removeItem(STORAGE_KEY_SWAPS_V2);
      } catch {
        // ignore storage quota errors
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal membaca file Excel. Pastikan file berformat .xlsx resmi klinik.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const addSwap = useCallback(
    (swap: Omit<SwapOverride, 'id' | 'createdAt'>) => {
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
          // ignore
        }
        return updated;
      });
    },
    []
  );

  const removeSwap = useCallback((swapId: string) => {
    setSwaps((prev) => {
      const updated = prev.filter((s) => s.id !== swapId);
      try {
        localStorage.setItem(STORAGE_KEY_SWAPS_V2, JSON.stringify(updated));
      } catch {
        // ignore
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
    setError(null);
    try {
      localStorage.removeItem(STORAGE_KEY_ACTIVE_V2);
      localStorage.removeItem(STORAGE_KEY_SWAPS_V2);
    } catch {
      // ignore
    }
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
  };
}
