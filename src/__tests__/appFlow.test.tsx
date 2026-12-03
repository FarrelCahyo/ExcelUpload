// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, it, expect, beforeEach } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  applySwapsToDayAssignments,
  formatSwapWhatsAppText,
  getNurseDayView,
  parseInternisExcelBuffer,
} from '../utils/excelParser';
import {
  getNextDayOffCountdown,
  resolveInitialDate,
  STORAGE_KEY_ACTIVE_V2,
  useScheduleStore,
} from '../hooks/useScheduleStore';
import { TabHariIniAfiz } from '../components/tabs/TabHariIniAfiz';
import { SwapOverride } from '../types/schedule';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

function ensureTestBrowserMocks() {
  const store = new Map<string, string>();
  const memoryStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: memoryStorage,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(window, 'localStorage', {
    value: memoryStorage,
    configurable: true,
    writable: true,
  });

  if (typeof window.matchMedia !== 'function') {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    });
  }
}

ensureTestBrowserMocks();

function readExcelFile(filename: string): File {
  const filePath = path.resolve(process.cwd(), filename);
  const buf = fs.readFileSync(filePath);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const file = new File([ab], filename, {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  if (typeof file.arrayBuffer !== 'function') {
    Object.defineProperty(file, 'arrayBuffer', {
      value: async () => ab,
    });
  }
  return file;
}

describe('Sheyla UsagiBerry v2 Flows (Replace Mode, Countdown, No Checkboxes & Swaps)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('accurately applies slot swap simulation between Afiz and another Nurse', async () => {
    const filePath = path.resolve(process.cwd(), 'NOVEMBER 2026.xlsx');
    const buf = fs.readFileSync(filePath);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);

    const book = await parseInternisExcelBuffer(ab, 'NOVEMBER 2026.xlsx');

    const beforeAfiz = getNurseDayView(book, '2026-11-11', 'Afiz');
    expect(beforeAfiz.slots).toHaveLength(1);
    const afizSlotId = beforeAfiz.slots[0].slotId;

    const swaps: SwapOverride[] = [
      {
        id: 'swap_test_1',
        dateISO: '2026-11-11',
        slotId: afizSlotId,
        fromNurse: 'Afiz',
        toNurse: 'Endang',
        note: 'Tukar slot Rabu',
        createdAt: '2026-11-11T08:00:00Z',
      },
    ];

    const afterAfiz = getNurseDayView(book, '2026-11-11', 'Afiz', swaps);
    expect(afterAfiz.slots).toHaveLength(0);
    expect(afterAfiz.status).toBe('LIBUR_OFF');

    const afterEndang = getNurseDayView(book, '2026-11-11', 'Endang', swaps);
    const swappedSlot = afterEndang.slots.find((s) => s.slotId === afizSlotId);
    expect(swappedSlot).toBeDefined();
    expect(swappedSlot?.swappedFrom).toBe('Afiz');
    expect(swappedSlot?.doctors.join(' ')).toContain('Dadang');

    const allSwapped = applySwapsToDayAssignments(
      book.dates['2026-11-11'].assignments,
      '2026-11-11',
      swaps
    );
    expect(allSwapped).toHaveLength(book.dates['2026-11-11'].assignments.length);

    const waText = formatSwapWhatsAppText(book, swaps[0]);
    expect(waText).toContain('Rabu, 2026-11-11');
    expect(waText).toContain('09.00 WIB');
    expect(waText).toContain('Dadang');
  });

  it('resolves initial date (today if present, else first date) and computes Milk Countdown', async () => {
    const filePath = path.resolve(process.cwd(), 'NOVEMBER 2026.xlsx');
    const buf = fs.readFileSync(filePath);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const book = await parseInternisExcelBuffer(ab, 'NOVEMBER 2026.xlsx');

    // Today inside book -> selects today
    expect(resolveInitialDate(book, '2026-11-11')).toBe('2026-11-11');
    // Today outside book -> selects first date in sorted book
    const firstDate = Object.keys(book.dates).sort()[0];
    expect(resolveInitialDate(book, '2026-12-03')).toBe(firstDate);

    // 2026-11-25 -> 3 days until Afiz cuti on 2026-11-28
    const countdown = getNextDayOffCountdown(book, 'Afiz', '2026-11-25');
    expect(countdown).not.toBeNull();
    expect(countdown?.days).toBe(3);
    expect(countdown?.targetDate).toBe('2026-11-28');
    expect(countdown?.isTodayOff).toBe(false);

    // On 2026-11-28 (CUTI_LP), countdown reports today off
    const onLeave = getNextDayOffCountdown(book, 'Afiz', '2026-11-28');
    expect(onLeave?.isTodayOff).toBe(true);
  });

  it('enforces Single Active Schedule Replace Mode without merging files', async () => {
    let storeApi!: ReturnType<typeof useScheduleStore>;
    const Harness: React.FC = () => {
      storeApi = useScheduleStore();
      return null;
    };

    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(<Harness />);
    });

    const oktFile = readExcelFile('OKTOBER AKHIR 2026.xlsx');
    await act(async () => {
      await storeApi.uploadFile(oktFile);
    });

    expect(storeApi.activeSchedule?.fileName).toBe('OKTOBER AKHIR 2026.xlsx');
    const oktDates = Object.keys(storeApi.book?.dates || {});
    expect(oktDates.some((d) => d.startsWith('2026-10-'))).toBe(true);

    // Upload second file -> replaces first completely (no merge)
    const novFile = readExcelFile('NOVEMBER 2026.xlsx');
    await act(async () => {
      await storeApi.uploadFile(novFile);
    });

    expect(storeApi.activeSchedule?.fileName).toBe('NOVEMBER 2026.xlsx');
    expect(storeApi.book?.sourceFiles).toEqual(['NOVEMBER 2026.xlsx']);
    const novDates = Object.keys(storeApi.book?.dates || {});
    expect(novDates.some((d) => d.startsWith('2026-10-'))).toBe(false);
    expect(novDates).toContain('2026-11-11');

    const storedRaw = localStorage.getItem(STORAGE_KEY_ACTIVE_V2);
    expect(storedRaw).toContain('NOVEMBER 2026.xlsx');
    expect(storedRaw).not.toContain('OKTOBER AKHIR 2026.xlsx');

    await act(async () => {
      root.unmount();
    });
    host.remove();
  });

  it('renders companion clinic tasks as read-only pastel pills with zero interactive checkboxes', async () => {
    const filePath = path.resolve(process.cwd(), 'NOVEMBER 2026.xlsx');
    const buf = fs.readFileSync(filePath);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const book = await parseInternisExcelBuffer(ab, 'NOVEMBER 2026.xlsx');

    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);

    await act(async () => {
      root.render(
        <TabHariIniAfiz
          book={book}
          selectedDate="2026-11-11"
          onSelectDate={() => {}}
          selectedNurse="Afiz"
        />
      );
    });

    const infoSection = host.querySelector('[data-testid="info-tugas-section"]');
    expect(infoSection).not.toBeNull();
    expect(infoSection?.textContent).toContain('piket stock bedah');
    expect(infoSection?.textContent).toContain('EVALUASI BPJS');

    // Strictly NO checkboxes or checklist labels
    expect(host.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);
    expect(host.querySelectorAll('[role="checkbox"]')).toHaveLength(0);
    expect(host.textContent).not.toMatch(/Checklist/i);

    await act(async () => {
      root.unmount();
    });
    host.remove();
  });
});
