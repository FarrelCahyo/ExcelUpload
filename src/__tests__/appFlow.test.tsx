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
import { TabHariIniAfiz } from '../components/tabs/TabHariIniAfiz';
import { TabCekDokter } from '../components/tabs/TabCekDokter';
import { TabIntipPerawat } from '../components/tabs/TabIntipPerawat';
import { TabUploadPic } from '../components/tabs/TabUploadPic';
import { UsagiNurseMascot } from '../components/kawaii/UsagiNurseMascot';
import { WeekStrip } from '../components/kawaii/WeekStrip';
import { FloatingDock } from '../components/layout/FloatingDock';
import { SkyHeader } from '../components/layout/SkyHeader';
import { FloatingScrollUsagi } from '../components/kawaii/FloatingScrollUsagi';
import { SHIFT_THEMES } from '../theme/shiftThemes';
import { getDoctorAvatarAsset } from '../utils/doctorAvatar';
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

  it('adapts KlinikPassCard layout for 1-doctor hero, multi-doctor stacked rows, and lembur 2 slots', async () => {
    const filePath = path.resolve(process.cwd(), 'NOVEMBER 2026.xlsx');
    const buf = fs.readFileSync(filePath);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const book = await parseInternisExcelBuffer(ab, 'NOVEMBER 2026.xlsx');

    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);

    // 1. 1 Slot 1 Dokter -> Hero Doctor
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
    expect(host.querySelector('[data-testid="doctor-hero-single"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="doctor-stacked-rows"]')).toBeNull();
    expect(host.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);

    // 2. 1 Slot 3 Dokter -> Stacked Doctor Rows
    await act(async () => {
      root.render(
        <TabHariIniAfiz
          book={book}
          selectedDate="2026-11-10"
          onSelectDate={() => {}}
          selectedNurse="Afiz"
        />
      );
    });
    const stacked = host.querySelector('[data-testid="doctor-stacked-rows"]');
    expect(stacked).not.toBeNull();
    expect(stacked?.textContent).toContain('dr. Agus');
    expect(stacked?.textContent).toContain('dr.Antonius');
    expect(stacked?.textContent).toContain('dr.Wahyu Sp.BTKV');
    expect(host.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);

    // 3. Lembur 2 Slot -> Slot 1 & Slot 2 Sub-Cards + Banner
    await act(async () => {
      root.render(
        <TabHariIniAfiz
          book={book}
          selectedDate="2026-11-13"
          onSelectDate={() => {}}
          selectedNurse="Afiz"
        />
      );
    });
    expect(host.querySelector('[data-testid="lembur-banner"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="lembur-slot-1"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="lembur-slot-2"]')).not.toBeNull();
    expect(host.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);

    await act(async () => {
      root.unmount();
    });
    host.remove();
  });

  it('triggers Usagi Petting / Love Streak Mode after 3 taps', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);

    await act(async () => {
      root.render(<UsagiNurseMascot theme={SHIFT_THEMES.strawberry} />);
    });

    const btn = host.querySelector('[data-testid="usagi-mascot-button"]') as HTMLButtonElement | null;
    expect(btn).not.toBeNull();
    expect(host.querySelector('[data-testid="usagi-love-streak"]')).toBeNull();

    for (let i = 0; i < 3; i += 1) {
      await act(async () => {
        btn!.click();
      });
    }

    const streakBadge = host.querySelector('[data-testid="usagi-love-streak"]');
    expect(streakBadge).not.toBeNull();
    expect(streakBadge?.textContent).toContain('Disayang ×3');

    for (let i = 0; i < 4; i += 1) {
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

    await act(async () => {
      root.unmount();
    });
    host.remove();
  });

  it('renders 3D doctor avatars, dayoff-pillow.webp on off days, and 3D dock icons with 0 checkboxes', async () => {
    expect(getDoctorAvatarAsset('Prof. Darmono')).toBe('/assets/kawaii/doc-senior.webp');
    expect(getDoctorAvatarAsset('dr. Witjitra')).toBe('/assets/kawaii/doc-female.webp');
    expect(getDoctorAvatarAsset('dr. Firsza')).toBe('/assets/kawaii/doc-female.webp');
    expect(getDoctorAvatarAsset('dr. Nur Anna')).toBe('/assets/kawaii/doc-female.webp');
    expect(getDoctorAvatarAsset('dr. Dadang Sp.OT')).toBe('/assets/kawaii/doc-male.webp');
    expect(getDoctorAvatarAsset('dr. Antonius')).toBe('/assets/kawaii/doc-male.webp');

    const filePath = path.resolve(process.cwd(), 'NOVEMBER 2026.xlsx');
    const buf = fs.readFileSync(filePath);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const book = await parseInternisExcelBuffer(ab, 'NOVEMBER 2026.xlsx');

    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);

    // Lembur 2 Slot renders all 3 doctor avatar kinds + 3D ribbon bow
    await act(async () => {
      root.render(
        <TabHariIniAfiz
          book={book}
          selectedDate="2026-11-13"
          onSelectDate={() => {}}
          selectedNurse="Afiz"
        />
      );
    });
    const srcs = Array.from(host.querySelectorAll('img')).map((img) => img.getAttribute('src'));
    expect(srcs).toContain('/assets/kawaii/ribbon-bow.webp');
    expect(srcs).toContain('/assets/kawaii/doc-senior.webp');
    expect(srcs).toContain('/assets/kawaii/doc-female.webp');
    expect(srcs).toContain('/assets/kawaii/doc-male.webp');
    expect(srcs).toContain('/assets/kawaii/heart-glossy.webp');
    expect(host.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);

    // Hari Libur (Minggu 8 Nov) renders dayoff-pillow.webp
    await act(async () => {
      root.render(
        <TabHariIniAfiz
          book={book}
          selectedDate="2026-11-08"
          onSelectDate={() => {}}
          selectedNurse="Afiz"
        />
      );
    });
    expect(host.querySelector('[data-testid="dayoff-card"]')).not.toBeNull();
    const offSrcs = Array.from(host.querySelectorAll('img')).map((img) => img.getAttribute('src'));
    expect(offSrcs).toContain('/assets/kawaii/dayoff-pillow.webp');
    expect(host.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);

    // FloatingDock renders all 4 3D WebP icons
    await act(async () => {
      root.render(
        <FloatingDock
          activeTab="HARI_INI"
          onSelectTab={() => {}}
          theme={SHIFT_THEMES.strawberry}
        />
      );
    });
    const dockSrcs = Array.from(host.querySelectorAll('img')).map((img) => img.getAttribute('src'));
    expect(dockSrcs).toContain('/assets/kawaii/dock-calendar.webp');
    expect(dockSrcs).toContain('/assets/kawaii/dock-stethoscope.webp');
    expect(dockSrcs).toContain('/assets/kawaii/dock-nurses.webp');
    expect(dockSrcs).toContain('/assets/kawaii/dock-upload.webp');

    await act(async () => {
      root.unmount();
    });
    host.remove();
  });

  it('keeps WeekStrip centered on selected far-right date, uses 16px inputs, and renders shift-*.webp without shift emojis', async () => {
    const filePath = path.resolve(process.cwd(), 'NOVEMBER 2026.xlsx');
    const buf = fs.readFileSync(filePath);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const book = await parseInternisExcelBuffer(ab, 'NOVEMBER 2026.xlsx');
    const dates = Object.keys(book.dates).sort();
    const nurseDays = Object.fromEntries(dates.map((d) => [d, getNurseDayView(book, d, 'Afiz')]));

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
            selectedDate="2026-11-08"
            onSelectDate={() => {}}
            nurseAllDays={nurseDays}
            theme={SHIFT_THEMES.strawberry}
            overtimeCount={5}
            onlyOvertimeFilter={false}
            onToggleOvertimeFilter={() => {}}
            onJumpToday={() => {}}
            onJumpTomorrow={() => {}}
          />
        );
      });

      const scroller = host.querySelector('[data-testid="week-strip-scroll"]') as HTMLDivElement;
      const farRightBtn = host.querySelector('[data-date-iso="2026-11-23"]') as HTMLButtonElement;
      Object.defineProperty(scroller, 'clientWidth', { configurable: true, value: 360 });
      Object.defineProperty(scroller, 'scrollWidth', { configurable: true, value: 1200 });
      Object.defineProperty(farRightBtn, 'offsetLeft', { configurable: true, value: 800 });
      Object.defineProperty(farRightBtn, 'clientWidth', { configurable: true, value: 47 });

      await act(async () => {
        root.render(
          <WeekStrip
            dates={dates}
            selectedDate="2026-11-23"
            onSelectDate={() => {}}
            nurseAllDays={nurseDays}
            theme={SHIFT_THEMES.strawberry}
            overtimeCount={5}
            onlyOvertimeFilter={false}
            onToggleOvertimeFilter={() => {}}
            onJumpToday={() => {}}
            onJumpTomorrow={() => {}}
          />
        );
      });

      const lastCall = scrollCalls[scrollCalls.length - 1];
      expect(lastCall?.behavior).toBe('smooth');
      expect((lastCall?.left ?? 0)).toBeGreaterThan(500);
      expect(scrollIntoViewCalls).toHaveLength(0);
    } finally {
      Element.prototype.scrollTo = origScrollTo;
      Element.prototype.scrollIntoView = origScrollIntoView;
    }

    // Shift WebP assets rendered, SkyHeader has pt-safe, and zero system shift emojis
    await act(async () => {
      root.render(
        <>
          <SkyHeader
            theme={SHIFT_THEMES.strawberry}
            periodBadge="NOVEMBER 2026"
            activeNurse="Afiz"
            onReturnToAfiz={() => {}}
            onQuickUpload={async () => {}}
          />
          <TabHariIniAfiz
            book={book}
            selectedDate="2026-11-13"
            onSelectDate={() => {}}
            selectedNurse="Afiz"
          />
          <TabCekDokter
            book={book}
            selectedDate="2026-11-13"
            onSelectDate={() => {}}
            swaps={[]}
            onInspectNurse={() => {}}
          />
          <TabIntipPerawat
            book={book}
            selectedDate="2026-11-13"
            onSelectDate={() => {}}
            peekedNurse="Lulut"
            onSelectPeekedNurse={() => {}}
          />
          <TabUploadPic
            book={book}
            periodBadge="NOVEMBER 2026"
            selectedDate="2026-11-13"
            selectedNurse="Afiz"
            swaps={[]}
            onUploadFile={async () => {}}
            onClearSchedule={() => {}}
            onAddSwap={() => {}}
            onRemoveSwap={() => {}}
            onClearSwaps={() => {}}
            isLoading={false}
          />
        </>
      );
    });

    const renderedSrcs = Array.from(host.querySelectorAll('img')).map((img) => img.getAttribute('src'));
    expect(renderedSrcs).toContain('/assets/kawaii/shift-pagi.webp');
    expect(renderedSrcs).toContain('/assets/kawaii/shift-sore.webp');
    expect(renderedSrcs).toContain('/assets/kawaii/shift-lembur.webp');
    expect(renderedSrcs).toContain('/assets/kawaii/shift-cuti.webp');

    const headerContent = host.querySelector('[data-testid="sky-header-content"]');
    expect(headerContent).not.toBeNull();
    expect(headerContent?.className).toContain('h-auto');
    expect(headerContent?.className).toContain('pt-6');
    expect(headerContent?.className).toContain('pb-10');

    const skyHeaderSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/layout/SkyHeader.tsx'),
      'utf8'
    );
    expect(skyHeaderSrc).not.toMatch(/\B-(?:top|mt)-\w+/);

    const text = host.textContent || '';
    expect(text).not.toMatch(/[☀️🌙✨🔥🎉🛌🌴⚡💕]/u);

    // Every visible form control enforces >= 16px utility to prevent iOS Safari auto-zoom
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

  it('toggles 1-month pastel sticker calendar drawer, picks end-of-month date, and closes drawer', async () => {
    const filePath = path.resolve(process.cwd(), 'NOVEMBER 2026.xlsx');
    const buf = fs.readFileSync(filePath);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const book = await parseInternisExcelBuffer(ab, 'NOVEMBER 2026.xlsx');
    const dates = Object.keys(book.dates).sort();
    const nurseDays = Object.fromEntries(dates.map((d) => [d, getNurseDayView(book, d, 'Afiz')]));

    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    let pickedDate = '2026-11-08';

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
          overtimeCount={5}
          onlyOvertimeFilter={false}
          onToggleOvertimeFilter={() => {}}
          onJumpToday={() => {}}
          onJumpTomorrow={() => {}}
        />
      );
    });

    const toggle = host.querySelector('[data-testid="month-drawer-toggle"]') as HTMLButtonElement;
    expect(toggle).not.toBeNull();
    expect(toggle.textContent).toContain('November 2026');
    expect(host.querySelector('[data-testid="month-calendar-drawer"]')).toBeNull();

    // Open 1-month drawer
    await act(async () => {
      toggle.click();
    });

    const drawer = host.querySelector('[data-testid="month-calendar-drawer"]');
    expect(drawer).not.toBeNull();
    expect(drawer?.textContent).toContain('SEN');
    expect(drawer?.textContent).toContain('MIN');
    expect(host.querySelectorAll('input[type="checkbox"]')).toHaveLength(0);
    expect(host.textContent || '').not.toMatch(/[☀️🌙✨🔥🎉🛌🌴⚡💕]/u);

    const endMonthBtn = drawer?.querySelector('[data-drawer-date="2026-11-28"]') as HTMLButtonElement;
    expect(endMonthBtn).not.toBeNull();

    // Pick date -> selects date and closes drawer
    await act(async () => {
      endMonthBtn.click();
    });

    expect(pickedDate).toBe('2026-11-28');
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

      const floating = host.querySelector('[data-testid="floating-scroll-usagi"]');
      expect(floating).not.toBeNull();

      const usagiBtn = host.querySelector('[data-testid="floating-usagi-button"]') as HTMLButtonElement;
      expect(usagiBtn).not.toBeNull();

      await act(async () => {
        usagiBtn.click();
      });
      expect(streak).toBe(1);
      await renderFloating();

      const bubble = host.querySelector('[data-testid="floating-usagi-bubble"]');
      expect(bubble).not.toBeNull();
      expect(bubble?.textContent).toContain('Disayang ×1');
      expect(bubble?.textContent || '').not.toMatch(/[☀️🌙✨🔥🎉🛌🌴⚡💕]/u);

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
