// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));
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
import { App } from '../App';
import { TabHariIniAfiz } from '../components/tabs/TabHariIniAfiz';
import { TabCekDokter } from '../components/tabs/TabCekDokter';
import { TabIntipPerawat } from '../components/tabs/TabIntipPerawat';
import { TabUploadPic } from '../components/tabs/TabUploadPic';
import { UploadWelcomeScreen } from '../components/UploadWelcomeScreen';
import { UsagiNurseMascot } from '../components/kawaii/UsagiNurseMascot';
import { WeekStrip } from '../components/kawaii/WeekStrip';
import { FloatingDock } from '../components/layout/FloatingDock';
import { SkyHeader } from '../components/layout/SkyHeader';
import { FloatingScrollUsagi } from '../components/kawaii/FloatingScrollUsagi';
import { SHIFT_THEMES } from '../theme/shiftThemes';
import { getDoctorAvatarAsset } from '../utils/doctorAvatar';
import { SwapOverride } from '../types/schedule';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const FIXTURES_DIR = path.resolve(process.cwd(), 'src/utils/__tests__/fixtures');
const EMOJI_REGEX = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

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

function readFixtureBuffer(filename: string): ArrayBuffer {
  const filePath = path.join(FIXTURES_DIR, filename);
  const buf = fs.readFileSync(filePath);
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

function readFixtureFile(filename: string, mime = 'application/octet-stream'): File {
  const ab = readFixtureBuffer(filename);
  const file = new File([ab], filename, { type: mime });
  if (typeof file.arrayBuffer !== 'function') {
    Object.defineProperty(file, 'arrayBuffer', {
      value: async () => ab,
    });
  }
  return file;
}

describe('Sheyla UsagiBerry v2.5 Flows (Hybrid Excel, Single Calendar, Safety & Zero Emoji)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('accurately applies slot swap simulation between two nurses and formats WA text without emoji', async () => {
    const ab = readFixtureBuffer('dummy-schedule.xlsx');
    const book = await parseInternisExcelBuffer(ab, 'dummy-schedule.xlsx');

    const beforeNadia = getNurseDayView(book, '2026-11-02', 'Nadia');
    expect(beforeNadia.slots).toHaveLength(1);
    const nadiaSlotId = beforeNadia.slots[0].slotId;

    const swaps: SwapOverride[] = [
      {
        id: 'swap_test_1',
        dateISO: '2026-11-02',
        slotId: nadiaSlotId,
        fromNurse: 'Nadia',
        toNurse: 'Rina',
        note: 'Tukar slot Senin',
        createdAt: '2026-11-02T08:00:00Z',
      },
    ];

    const afterNadia = getNurseDayView(book, '2026-11-02', 'Nadia', swaps);
    expect(afterNadia.slots).toHaveLength(0);
    expect(afterNadia.status).toBe('LIBUR_OFF');

    const afterRina = getNurseDayView(book, '2026-11-02', 'Rina', swaps);
    const swappedSlot = afterRina.slots.find((s) => s.slotId === nadiaSlotId);
    expect(swappedSlot).toBeDefined();
    expect(swappedSlot?.swappedFrom).toBe('Nadia');
    expect(swappedSlot?.doctors.join(' ')).toContain('Andi Pratama');

    const allSwapped = applySwapsToDayAssignments(
      book.dates['2026-11-02'].assignments,
      '2026-11-02',
      swaps
    );
    expect(allSwapped).toHaveLength(book.dates['2026-11-02'].assignments.length);

    const waText = formatSwapWhatsAppText(book, swaps[0]);
    expect(waText).toContain('Nadia');
    expect(waText).toContain('Rina');
    expect(waText).toContain('08.00 WIB');
    expect(waText).not.toMatch(EMOJI_REGEX);
  });

  it('resolves initial date (today if present, else first date) and computes Milk Countdown', async () => {
    const ab = readFixtureBuffer('dummy-schedule.xlsx');
    const book = await parseInternisExcelBuffer(ab, 'dummy-schedule.xlsx');

    expect(resolveInitialDate(book, '2026-11-04')).toBe('2026-11-04');
    const firstDate = Object.keys(book.dates).sort()[0];
    expect(resolveInitialDate(book, '2026-12-03')).toBe(firstDate);

    // 2026-11-02 -> 3 days until Nadia CUTI_LP on 2026-11-05
    const countdown = getNextDayOffCountdown(book, 'Nadia', '2026-11-02');
    expect(countdown).not.toBeNull();
    expect(countdown?.days).toBe(3);
    expect(countdown?.targetDate).toBe('2026-11-05');
    expect(countdown?.isTodayOff).toBe(false);

    // On 2026-11-05 (CUTI_LP), countdown reports today off
    const onLeave = getNextDayOffCountdown(book, 'Nadia', '2026-11-05');
    expect(onLeave?.isTodayOff).toBe(true);
  });

  it('enforces Replace Mode when uploading dummy-schedule.xlsx then real BIFF8 dummy-schedule.xls and emits success notice', async () => {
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

    const xlsxFile = readFixtureFile(
      'dummy-schedule.xlsx',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    await act(async () => {
      await storeApi.uploadFile(xlsxFile);
    });

    expect(storeApi.activeSchedule?.fileName).toBe('dummy-schedule.xlsx');
    expect(storeApi.notice?.type).toBe('success');
    expect(Object.keys(storeApi.book?.dates || {})).toContain('2026-11-07');

    // Replace with real binary BIFF8 .xls
    const xlsFile = readFixtureFile('dummy-schedule.xls', 'application/vnd.ms-excel');
    await act(async () => {
      await storeApi.uploadFile(xlsFile);
    });

    expect(storeApi.activeSchedule?.fileName).toBe('dummy-schedule.xls');
    expect(storeApi.book?.sourceFiles).toEqual(['dummy-schedule.xls']);
    expect(Object.keys(storeApi.book?.dates || {})).toEqual([
      '2026-11-02',
      '2026-11-03',
      '2026-11-04',
    ]);
    expect(storeApi.notice?.type).toBe('success');
    expect(storeApi.notice?.message).toContain('dummy-schedule.xls');

    const storedRaw = localStorage.getItem(STORAGE_KEY_ACTIVE_V2);
    expect(storedRaw).toContain('dummy-schedule.xls');
    expect(storedRaw).not.toContain('dummy-schedule.xlsx');

    await act(async () => {
      root.unmount();
    });
    host.remove();
  });

  it('shows Sheet Picker modal when uploading ambiguous multi-sheet workbook and activates selected sheet', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);

    await act(async () => {
      root.render(<App />);
    });

    const fileInput = host.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).not.toBeNull();
    expect(fileInput.getAttribute('accept')).toBe('.xlsx,.xls,.xlsm,.ods,.csv');

    const ambFile = readFixtureFile('dummy-ambiguous.xlsx');
    Object.defineProperty(fileInput, 'files', {
      configurable: true,
      value: [ambFile],
    });

    await act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 120));
    });

    const modal = host.querySelector('[data-testid="sheet-picker-modal"]');
    expect(modal).not.toBeNull();
    expect(modal?.textContent).toContain('Unit A');
    expect(modal?.textContent).toContain('Unit B');
    expect(modal?.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);
    expect(modal?.textContent || '').not.toMatch(EMOJI_REGEX);

    const pickB = host.querySelector('[data-testid="sheet-option-Unit B"]') as HTMLButtonElement;
    expect(pickB).not.toBeNull();
    await act(async () => {
      pickB.click();
      await new Promise((r) => setTimeout(r, 120));
    });

    expect(host.querySelector('[data-testid="sheet-picker-modal"]')).toBeNull();
    const toast = host.querySelector('[data-testid="app-notice-toast"]');
    expect(toast).not.toBeNull();
    expect(toast?.textContent).toContain('dummy-ambiguous.xlsx');

    await act(async () => {
      root.unmount();
    });
    host.remove();
  });

  it('uses Single Calendar (no duplicate Peta Dinas grid) with 4-chip monthly summary that opens MonthCalendarDrawer', async () => {
    const ab = readFixtureBuffer('dummy-schedule.xlsx');
    const book = await parseInternisExcelBuffer(ab, 'dummy-schedule.xlsx');

    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);

    await act(async () => {
      root.render(
        <TabHariIniAfiz
          book={book}
          selectedDate="2026-11-02"
          onSelectDate={() => {}}
          selectedNurse="Nadia"
        />
      );
    });

    // Old duplicate Peta Dinas calendar grid is removed
    expect(host.textContent).not.toContain('Peta Dinas');

    // Companion tasks remain read-only pastel pills with zero checkboxes
    const infoSection = host.querySelector('[data-testid="info-tugas-section"]');
    expect(infoSection).not.toBeNull();
    expect(infoSection?.textContent).toContain('Dressing luka');
    expect(infoSection?.textContent).toContain('EVALUASI BPJS FIKTIF');
    expect(host.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);
    expect(host.querySelectorAll('[role="checkbox"]')).toHaveLength(0);
    expect(host.textContent).not.toMatch(/Checklist/i);

    // Compact monthly summary card replaces grid
    const summaryCard = host.querySelector('[data-testid="monthly-summary-card"]');
    expect(summaryCard).not.toBeNull();
    expect(summaryCard?.textContent).toContain('Lembur');
    expect(summaryCard?.textContent).toContain('Pagi');
    expect(summaryCard?.textContent).toContain('Sore');
    expect(summaryCard?.textContent).toContain('Cuti/Libur');

    // Clicking "Buka Kalender 1 Bulan" opens MonthCalendarDrawer inside WeekStrip
    expect(host.querySelector('[data-testid="month-calendar-drawer"]')).toBeNull();
    const openBtn = host.querySelector('[data-testid="open-month-calendar-btn"]') as HTMLButtonElement;
    expect(openBtn).not.toBeNull();
    await act(async () => {
      openBtn.click();
    });
    expect(host.querySelector('[data-testid="month-calendar-drawer"]')).not.toBeNull();

    // Ensure zero duplicate calendar grid also inside TabIntipPerawat
    await act(async () => {
      root.render(
        <TabIntipPerawat
          book={book}
          selectedDate="2026-11-02"
          onSelectDate={() => {}}
          peekedNurse="Rina"
          onSelectPeekedNurse={() => {}}
        />
      );
    });
    expect(host.textContent).not.toContain('Peta Dinas');
    expect(host.querySelector('[data-testid="monthly-summary-card"]')).not.toBeNull();

    await act(async () => {
      root.unmount();
    });
    host.remove();
  });

  it('adapts KlinikPassCard layout for single hero doctor, lembur 2 slots, and day off pillow', async () => {
    const ab = readFixtureBuffer('dummy-schedule.xlsx');
    const book = await parseInternisExcelBuffer(ab, 'dummy-schedule.xlsx');

    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);

    // 1. 1 Slot 1 Dokter -> Hero Doctor
    await act(async () => {
      root.render(
        <TabHariIniAfiz
          book={book}
          selectedDate="2026-11-02"
          onSelectDate={() => {}}
          selectedNurse="Nadia"
        />
      );
    });
    expect(host.querySelector('[data-testid="doctor-hero-single"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="doctor-stacked-rows"]')).toBeNull();

    // 2. Lembur 2 Slot (2026-11-04) -> Slot 1 & Slot 2 + Banner
    await act(async () => {
      root.render(
        <TabHariIniAfiz
          book={book}
          selectedDate="2026-11-04"
          onSelectDate={() => {}}
          selectedNurse="Nadia"
        />
      );
    });
    expect(host.querySelector('[data-testid="lembur-banner"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="lembur-slot-1"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="lembur-slot-2"]')).not.toBeNull();
    expect(host.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);

    // 3. Cuti/Libur (2026-11-05) -> Day Off Pillow
    await act(async () => {
      root.render(
        <TabHariIniAfiz
          book={book}
          selectedDate="2026-11-05"
          onSelectDate={() => {}}
          selectedNurse="Nadia"
        />
      );
    });
    expect(host.querySelector('[data-testid="dayoff-card"]')).not.toBeNull();
    const offSrcs = Array.from(host.querySelectorAll('img')).map((img) => img.getAttribute('src'));
    expect(offSrcs).toContain('/assets/kawaii/dayoff-pillow.webp');

    await act(async () => {
      root.unmount();
    });
    host.remove();
  });

  it('triggers Usagi Love Streak Mode after 3 taps and keeps word boundary intact for non-Afiz names', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);

    await act(async () => {
      root.render(<UsagiNurseMascot theme={SHIFT_THEMES.strawberry} nurseName="Rina" />);
    });

    const btn = host.querySelector('[data-testid="usagi-mascot-button"]') as HTMLButtonElement | null;
    expect(btn).not.toBeNull();
    expect(host.querySelector('[data-testid="usagi-love-streak"]')).toBeNull();

    for (let i = 0; i < 7; i += 1) {
      await act(async () => {
        btn!.click();
      });
    }

    const streak7 = host.querySelector('[data-testid="usagi-love-streak"]');
    expect(streak7?.textContent).toContain('Disayang ×7');
    expect(streak7?.className).toContain('w-auto');
    expect(streak7?.className).toContain('max-w-none');
    expect(streak7?.className).toContain('px-3.5');
    expect(streak7?.className).toContain('whitespace-nowrap');
    expect(streak7?.className).toContain('shrink-0');

    const bubbleText = host.querySelector('[data-testid="usagi-speech-bubble"]')?.textContent || '';
    expect(bubbleText).not.toContain('Rinanya');

    await act(async () => {
      root.unmount();
    });
    host.remove();
  });

  it('requires inline confirmation before clearing schedule or replacing while swaps exist, and fixes swap form defaults', async () => {
    const ab = readFixtureBuffer('dummy-schedule.xlsx');
    const book = await parseInternisExcelBuffer(ab, 'dummy-schedule.xlsx');
    const slot = getNurseDayView(book, '2026-11-02', 'Nadia').slots[0];
    const existingSwap: SwapOverride = {
      id: 'sw_1',
      dateISO: '2026-11-02',
      slotId: slot.slotId,
      fromNurse: 'Nadia',
      toNurse: 'Rina',
      createdAt: '2026-11-01T00:00:00Z',
    };

    const onClearSchedule = vi.fn();
    const onAddSwap = vi.fn();
    const onUploadFile = vi.fn(async () => {});

    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);

    await act(async () => {
      root.render(
        <TabUploadPic
          book={book}
          periodBadge="dummy-schedule"
          selectedDate="2026-11-01" // Sunday / not in book -> must fall back cleanly
          selectedNurse="Nadia"
          swaps={[existingSwap]}
          onUploadFile={onUploadFile}
          onClearSchedule={onClearSchedule}
          onAddSwap={onAddSwap}
          onRemoveSwap={() => {}}
          onClearSwaps={() => {}}
          isLoading={false}
        />
      );
    });

    // Clear schedule requires confirmation
    const reqClearBtn = host.querySelector('[data-testid="request-clear-schedule-btn"]') as HTMLButtonElement;
    await act(async () => {
      reqClearBtn.click();
    });
    expect(onClearSchedule).not.toHaveBeenCalled();
    expect(host.querySelector('[data-testid="confirm-clear-schedule-panel"]')).not.toBeNull();

    const confirmClearBtn = host.querySelector('[data-testid="confirm-clear-schedule-btn"]') as HTMLButtonElement;
    await act(async () => {
      confirmClearBtn.click();
    });
    expect(onClearSchedule).toHaveBeenCalledTimes(1);

    // Replace file with existing swaps prompts confirmation
    const fileInput = host.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput.getAttribute('accept')).toBe('.xlsx,.xls,.xlsm,.ods,.csv');
    const replacement = readFixtureFile('dummy-schedule.xls');
    Object.defineProperty(fileInput, 'files', {
      configurable: true,
      value: [replacement],
    });
    await act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(onUploadFile).not.toHaveBeenCalled();
    expect(host.querySelector('[data-testid="confirm-replace-files-panel"]')).not.toBeNull();

    const confirmReplaceBtn = host.querySelector('[data-testid="confirm-replace-files-btn"]') as HTMLButtonElement;
    await act(async () => {
      confirmReplaceBtn.click();
    });
    expect(onUploadFile).toHaveBeenCalledTimes(1);

    // Submit swap form directly -> must use fallback nurse from file (not hardcoded 'Endang') and non-Sunday date
    const form = host.querySelector('form') as HTMLFormElement;
    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(onAddSwap).toHaveBeenCalledTimes(1);
    const submitted = onAddSwap.mock.calls[0][0];
    expect(submitted.dateISO).toBe('2026-11-02');
    expect(submitted.toNurse).not.toBe('Endang');
    expect(book.allNurses).toContain(submitted.toNurse);

    await act(async () => {
      root.unmount();
    });
    host.remove();
  });

  it('keeps 3D avatars, dock icons, WeekStrip centering without scrollIntoView, 16px controls, safe SkyHeader, and zero emoji across HTML/UI', async () => {
    expect(getDoctorAvatarAsset('Prof. Darmono')).toBe('/assets/kawaii/doc-senior.webp');
    expect(getDoctorAvatarAsset('dr. Witjitra')).toBe('/assets/kawaii/doc-female.webp');
    expect(getDoctorAvatarAsset('dr. Dadang Sp.OT')).toBe('/assets/kawaii/doc-male.webp');

    const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    const titleMatch = indexHtml.match(/<title>([\s\S]*?)<\/title>/i);
    expect(titleMatch?.[1]).toBe('Sheyla — Jadwal Shift UsagiBerry');
    expect(titleMatch?.[1] || '').not.toMatch(EMOJI_REGEX);

    const ab = readFixtureBuffer('dummy-schedule.xlsx');
    const book = await parseInternisExcelBuffer(ab, 'dummy-schedule.xlsx');
    const dates = Object.keys(book.dates).sort();
    const nurseDays = Object.fromEntries(dates.map((d) => [d, getNurseDayView(book, d, 'Nadia')]));

    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);

    const weekStripSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/kawaii/WeekStrip.tsx'),
      'utf8'
    );
    expect(weekStripSrc).not.toContain('scrollIntoView');

    const scrollIntoViewCalls: unknown[] = [];
    const origScrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (...args: unknown[]) {
      scrollIntoViewCalls.push(args);
    } as typeof Element.prototype.scrollIntoView;

    const scrollCalls: Array<ScrollToOptions | undefined> = [];
    const origScrollTo = Element.prototype.scrollTo;
    Element.prototype.scrollTo = function (opts?: ScrollToOptions) {
      scrollCalls.push(opts);
    } as typeof Element.prototype.scrollTo;

    try {
      await act(async () => {
        root.render(
          <WeekStrip
            dates={dates}
            selectedDate="2026-11-02"
            onSelectDate={() => {}}
            nurseAllDays={nurseDays}
            theme={SHIFT_THEMES.strawberry}
            overtimeCount={1}
            onlyOvertimeFilter={false}
            onToggleOvertimeFilter={() => {}}
            onJumpToday={() => {}}
            onJumpTomorrow={() => {}}
          />
        );
      });

      const scroller = host.querySelector('[data-testid="week-strip-scroll"]') as HTMLDivElement;
      const farRightBtn = host.querySelector('[data-date-iso="2026-11-07"]') as HTMLButtonElement;
      Object.defineProperty(scroller, 'clientWidth', { configurable: true, value: 300 });
      Object.defineProperty(scroller, 'scrollWidth', { configurable: true, value: 1200 });
      Object.defineProperty(farRightBtn, 'offsetLeft', { configurable: true, value: 800 });
      Object.defineProperty(farRightBtn, 'clientWidth', { configurable: true, value: 50 });

      await act(async () => {
        root.render(
          <WeekStrip
            dates={dates}
            selectedDate="2026-11-07"
            onSelectDate={() => {}}
            nurseAllDays={nurseDays}
            theme={SHIFT_THEMES.strawberry}
            overtimeCount={1}
            onlyOvertimeFilter={false}
            onToggleOvertimeFilter={() => {}}
            onJumpToday={() => {}}
            onJumpTomorrow={() => {}}
          />
        );
      });

      const lastCall = scrollCalls[scrollCalls.length - 1];
      expect(lastCall?.behavior).toBe('smooth');
      expect(lastCall?.left ?? 0).toBeGreaterThan(500);
      expect(scrollIntoViewCalls).toHaveLength(0);
    } finally {
      Element.prototype.scrollTo = origScrollTo;
      Element.prototype.scrollIntoView = origScrollIntoView;
    }

    await act(async () => {
      root.render(
        <>
          <SkyHeader
            theme={SHIFT_THEMES.strawberry}
            periodBadge="November 2026"
            activeNurse="Nadia"
            primaryNurse="Nadia"
            onReturnToAfiz={() => {}}
            onQuickUpload={async () => {}}
          />
          <UploadWelcomeScreen onUploadFile={async () => {}} isLoading={false} error={null} />
          <TabHariIniAfiz
            book={book}
            selectedDate="2026-11-04"
            onSelectDate={() => {}}
            selectedNurse="Nadia"
          />
          <TabCekDokter
            book={book}
            selectedDate="2026-11-04"
            onSelectDate={() => {}}
            swaps={[]}
            onInspectNurse={() => {}}
          />
          <TabIntipPerawat
            book={book}
            selectedDate="2026-11-04"
            onSelectDate={() => {}}
            peekedNurse="Rina"
            onSelectPeekedNurse={() => {}}
          />
          <TabUploadPic
            book={book}
            periodBadge="November 2026"
            selectedDate="2026-11-04"
            selectedNurse="Nadia"
            swaps={[]}
            onUploadFile={async () => {}}
            onClearSchedule={() => {}}
            onAddSwap={() => {}}
            onRemoveSwap={() => {}}
            onClearSwaps={() => {}}
            isLoading={false}
          />
          <FloatingDock
            activeTab="HARI_INI"
            onSelectTab={() => {}}
            theme={SHIFT_THEMES.strawberry}
          />
        </>
      );
    });

    const renderedSrcs = Array.from(host.querySelectorAll('img')).map((img) => img.getAttribute('src'));
    expect(renderedSrcs).toContain('/assets/kawaii/shift-pagi.webp');
    expect(renderedSrcs).toContain('/assets/kawaii/shift-sore.webp');
    expect(renderedSrcs).toContain('/assets/kawaii/shift-lembur.webp');
    expect(renderedSrcs).toContain('/assets/kawaii/shift-cuti.webp');
    expect(renderedSrcs).toContain('/assets/kawaii/dock-calendar.webp');
    expect(renderedSrcs).toContain('/assets/kawaii/dock-stethoscope.webp');
    expect(renderedSrcs).toContain('/assets/kawaii/dock-nurses.webp');
    expect(renderedSrcs).toContain('/assets/kawaii/dock-upload.webp');

    const badge = host.querySelector('[data-testid="header-period-badge"]');
    expect(badge?.tagName).toBe('SPAN');

    const headerContent = host.querySelector('[data-testid="sky-header-content"]');
    expect(headerContent?.className).toContain('h-auto');
    expect(headerContent?.className).toContain('pt-6');
    expect(headerContent?.className).toContain('pb-10');

    const skyHeaderSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/layout/SkyHeader.tsx'),
      'utf8'
    );
    expect(skyHeaderSrc).not.toMatch(/\B-(?:top|mt)-\w+/);

    expect(host.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);
    expect(host.textContent || '').not.toMatch(EMOJI_REGEX);

    const fileInputs = Array.from(host.querySelectorAll('input[type="file"]'));
    expect(fileInputs.length).toBeGreaterThanOrEqual(3);
    for (const fi of fileInputs) {
      expect(fi.getAttribute('accept')).toBe('.xlsx,.xls,.xlsm,.ods,.csv');
    }

    const controls = Array.from(host.querySelectorAll('input:not([type="file"]), select'));
    expect(controls.length).toBeGreaterThanOrEqual(4);
    for (const el of controls) {
      expect(el.className).toContain('text-[16px]');
    }

    await act(async () => {
      root.unmount();
    });
    host.remove();
  });

  it('toggles 1-month pastel sticker calendar drawer, picks date, and closes drawer', async () => {
    const ab = readFixtureBuffer('dummy-schedule.xlsx');
    const book = await parseInternisExcelBuffer(ab, 'dummy-schedule.xlsx');
    const dates = Object.keys(book.dates).sort();
    const nurseDays = Object.fromEntries(dates.map((d) => [d, getNurseDayView(book, d, 'Nadia')]));

    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    let pickedDate = '2026-11-02';

    await act(async () => {
      root.render(
        <WeekStrip
          dates={dates}
          selectedDate={pickedDate}
          onSelectDate={(d) => {
            pickedDate = d;
          }}
          nurseAllDays={nurseDays}
          theme={SHIFT_THEMES.strawberry}
          overtimeCount={1}
          onlyOvertimeFilter={false}
          onToggleOvertimeFilter={() => {}}
          onJumpToday={() => {}}
          onJumpTomorrow={() => {}}
        />
      );
    });

    const toggle = host.querySelector('[data-testid="month-drawer-toggle"]') as HTMLButtonElement;
    expect(toggle.getAttribute('aria-controls')).toBe('month-calendar-drawer');
    expect(toggle.textContent).toContain('November 2026');
    expect(host.querySelector('[data-testid="month-calendar-drawer"]')).toBeNull();

    await act(async () => {
      toggle.click();
    });

    const drawer = host.querySelector('[data-testid="month-calendar-drawer"]');
    expect(drawer).not.toBeNull();
    expect(drawer?.getAttribute('id')).toBe('month-calendar-drawer');
    expect(drawer?.textContent).toContain('SEN');
    expect(drawer?.textContent).toContain('MIN');
    expect(host.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);
    expect(host.textContent || '').not.toMatch(EMOJI_REGEX);

    const endBtn = drawer?.querySelector('[data-drawer-date="2026-11-07"]') as HTMLButtonElement;
    expect(endBtn).not.toBeNull();
    await act(async () => {
      endBtn.click();
    });

    expect(pickedDate).toBe('2026-11-07');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    await act(async () => {
      await new Promise((r) => setTimeout(r, 380));
    });
    expect(host.querySelector('[data-testid="month-calendar-drawer"]')).toBeNull();

    await act(async () => {
      root.unmount();
    });
    host.remove();
  });

  it('reveals FloatingScrollUsagi when scrolled past 140px, handles tap bubble & back-to-top', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);

    const origScrollYDesc = Object.getOwnPropertyDescriptor(window, 'scrollY');
    const origScrollTo = window.scrollTo;
    let currentY = 0;
    let scrolledBackToTop = false;

    Object.defineProperty(window, 'scrollY', {
      configurable: true,
      get: () => currentY,
    });
    window.scrollTo = ((opts?: ScrollToOptions | number) => {
      if (typeof opts === 'object' && opts?.top === 0) {
        scrolledBackToTop = true;
      }
    }) as typeof window.scrollTo;

    let streak = 0;
    const renderFloating = async () => {
      await act(async () => {
        root.render(
          <FloatingScrollUsagi
            theme={SHIFT_THEMES.strawberry}
            activeTab="HARI_INI"
            loveStreak={streak}
            onIncrementStreak={() => {
              streak += 1;
            }}
          />
        );
      });
    };

    try {
      await renderFloating();
      expect(host.querySelector('[data-testid="floating-scroll-usagi"]')).toBeNull();

      currentY = 320;
      await act(async () => {
        window.dispatchEvent(new Event('scroll'));
      });

      expect(host.querySelector('[data-testid="floating-scroll-usagi"]')).not.toBeNull();

      const usagiBtn = host.querySelector('[data-testid="floating-usagi-button"]') as HTMLButtonElement;
      await act(async () => {
        usagiBtn.click();
      });
      expect(streak).toBe(1);
      await renderFloating();

      const bubble = host.querySelector('[data-testid="floating-usagi-bubble"]');
      expect(bubble?.textContent).toContain('Disayang ×1');
      expect(bubble?.textContent || '').not.toMatch(EMOJI_REGEX);

      const peekBtn = host.querySelector('[data-testid="floating-usagi-peek-toggle"]') as HTMLButtonElement;
      await act(async () => {
        peekBtn.click();
      });
      expect(peekBtn.getAttribute('aria-label')).toContain('Tampilkan Usagi');

      await act(async () => {
        peekBtn.click();
      });
      const backTopBtn = host.querySelector('[data-testid="floating-usagi-back-to-top"]') as HTMLButtonElement;
      await act(async () => {
        backTopBtn.click();
      });
      expect(scrolledBackToTop).toBe(true);
    } finally {
      if (origScrollYDesc) {
        Object.defineProperty(window, 'scrollY', origScrollYDesc);
      } else {
        delete (window as unknown as { scrollY?: number }).scrollY;
      }
      window.scrollTo = origScrollTo;
      await act(async () => {
        root.unmount();
      });
      host.remove();
    }
  });
});
