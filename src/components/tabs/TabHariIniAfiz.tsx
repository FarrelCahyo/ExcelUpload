import React, { useMemo, useState } from 'react';
import { Bell, Calendar as CalendarIcon, ArrowRight } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import {
  NurseDaySummary,
  ParsedScheduleBook,
  SwapOverride,
} from '../../types/schedule';
import { getNurseDayView } from '../../utils/excelParser';
import { getNextDayOffCountdown } from '../../hooks/useScheduleStore';
import { getShiftTheme, SHIFT_THEMES, ShiftThemeToken } from '../../theme/shiftThemes';
import { WeekStrip } from '../kawaii/WeekStrip';
import { KlinikPassCard } from '../kawaii/KlinikPassCard';
import { ShiftIcon } from '../kawaii/ShiftIcon';

interface TabHariIniAfizProps {
  book: ParsedScheduleBook;
  selectedDate: string;
  onSelectDate: (dateISO: string) => void;
  selectedNurse: string;
  swaps?: SwapOverride[];
  theme?: ShiftThemeToken;
  isPeekMode?: boolean;
  onGoToPeekTab?: () => void;
}

export const TabHariIniAfiz: React.FC<TabHariIniAfizProps> = ({
  book,
  selectedDate,
  onSelectDate,
  selectedNurse,
  swaps = [],
  theme: propTheme,
  isPeekMode = false,
  onGoToPeekTab,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [onlyOvertimeFilter, setOnlyOvertimeFilter] = useState(false);
  const [isMonthOpen, setIsMonthOpen] = useState(false);

  const sortedDates = useMemo(() => Object.keys(book.dates).sort(), [book.dates]);

  const nurseAllDays = useMemo(() => {
    const map: Record<string, NurseDaySummary> = {};
    for (const d of sortedDates) {
      map[d] = getNurseDayView(book, d, selectedNurse, swaps);
    }
    return map;
  }, [book, sortedDates, selectedNurse, swaps]);

  const overtimeDates = useMemo(
    () => sortedDates.filter((d) => nurseAllDays[d]?.status === 'LEMBUR_2_SLOT'),
    [sortedDates, nurseAllDays]
  );

  const visibleStripDates = useMemo(() => {
    if (onlyOvertimeFilter) return overtimeDates;
    return sortedDates;
  }, [onlyOvertimeFilter, overtimeDates, sortedDates]);

  const currentSummary: NurseDaySummary = useMemo(
    () => nurseAllDays[selectedDate] ?? getNurseDayView(book, selectedDate, selectedNurse, swaps),
    [nurseAllDays, book, selectedDate, selectedNurse, swaps]
  );

  const activeTheme = propTheme || getShiftTheme(currentSummary.status);

  const countdown = useMemo(
    () => getNextDayOffCountdown(book, selectedNurse, selectedDate, swaps),
    [book, selectedNurse, selectedDate, swaps]
  );

  // Consistent across ALL dates in the schedule file (matches WeekStrip & MonthCalendarDrawer)
  const stats = useMemo(() => {
    let pagi = 0;
    let sore = 0;
    let lembur = 0;
    let cutiOff = 0;
    for (const d of sortedDates) {
      const st = nurseAllDays[d]?.status;
      if (st === 'LEMBUR_2_SLOT') lembur += 1;
      else if (st === 'REGULER_PAGI') pagi += 1;
      else if (st === 'REGULER_SORE') sore += 1;
      else if (st === 'CUTI_LP' || st === 'LIBUR_OFF') cutiOff += 1;
    }
    return { pagi, sore, lembur, cutiOff };
  }, [sortedDates, nurseAllDays]);

  const handleOpenMonthCalendar = () => {
    setIsMonthOpen(true);
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({
        top: 0,
        behavior: shouldReduceMotion ? 'auto' : 'smooth',
      });
    }
  };

  const handleJumpOffset = (offsetDays: number) => {
    const now = new Date();
    now.setDate(now.getDate() + offsetDays);
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const targetISO = `${yyyy}-${mm}-${dd}`;
    setOnlyOvertimeFilter(false);
    if (book.dates[targetISO]) {
      onSelectDate(targetISO);
      return;
    }
    const idx = sortedDates.indexOf(selectedDate);
    if (idx !== -1) {
      const nextIdx = Math.min(Math.max(0, idx + offsetDays), sortedDates.length - 1);
      onSelectDate(sortedDates[nextIdx]);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      {/* 1. Horizontal Gummy Week Strip + Expandable Monthly Drawer */}
      <WeekStrip
        dates={visibleStripDates}
        allDates={sortedDates}
        selectedDate={selectedDate}
        onSelectDate={onSelectDate}
        onSelectDateFromDrawer={(dISO) => {
          if (onlyOvertimeFilter && !overtimeDates.includes(dISO)) {
            setOnlyOvertimeFilter(false);
          }
          onSelectDate(dISO);
        }}
        nurseAllDays={nurseAllDays}
        theme={activeTheme}
        overtimeCount={overtimeDates.length}
        onlyOvertimeFilter={onlyOvertimeFilter}
        onToggleOvertimeFilter={() => {
          const nextVal = !onlyOvertimeFilter;
          setOnlyOvertimeFilter(nextVal);
          if (nextVal && overtimeDates.length > 0 && !overtimeDates.includes(selectedDate)) {
            onSelectDate(overtimeDates[0]);
          }
        }}
        onJumpToday={() => handleJumpOffset(0)}
        onJumpTomorrow={() => handleJumpOffset(1)}
        isMonthOpen={isMonthOpen}
        onToggleMonth={() => setIsMonthOpen((prev) => !prev)}
        onSetMonthOpen={setIsMonthOpen}
      />

      {/* 2. Hero Klinik Pass ("Cute Ticket") */}
      <KlinikPassCard
        summary={currentSummary}
        theme={activeTheme}
        countdown={countdown}
        selectedNurse={selectedNurse}
      />

      {/* 3. Case Presentation Reminder (Selasa & Rabu) */}
      {currentSummary.isCasePresentationDay && (
        <div
          className="rounded-[20px] px-4 py-3 flex items-center gap-3"
          style={{
            backgroundColor: SHIFT_THEMES.buttercream.pillSoftBg,
            border: `1px solid ${SHIFT_THEMES.buttercream.borderCard}`,
            color: SHIFT_THEMES.buttercream.textPrimary,
          }}
        >
          <Bell className="w-4 h-4 shrink-0" style={{ color: SHIFT_THEMES.buttercream.accent }} />
          <div className="text-xs font-medium leading-snug">
            <span className="font-display font-bold">Hari {currentSummary.dayNameID}:</span>{' '}
            <span>Presentasi kasus siap jam 12.00 WIB</span>
          </div>
        </div>
      )}

      {/* 4. Compact Monthly Shift Summary (Replaces Duplicate Calendar Grid) */}
      <section
        aria-label="Ringkasan Bulan Ini"
        data-testid="monthly-summary-card"
        className="rounded-[24px] p-4"
        style={{
          background: 'linear-gradient(180deg, #FFFFFF 0%, #FFFDFD 100%)',
          border: '1.5px solid rgba(255, 255, 255, 0.95)',
          boxShadow: activeTheme.tonalShadow,
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="min-w-0">
            <h2
              className="font-display text-sm font-bold leading-tight"
              style={{ color: activeTheme.textPrimary }}
            >
              Ringkasan Bulan Ini
            </h2>
            <p className="text-[10.5px] font-semibold truncate" style={{ color: activeTheme.textMuted }}>
              {selectedNurse} · {sortedDates.length} hari tercatat
            </p>
          </div>

          <button
            type="button"
            data-testid="open-month-calendar-btn"
            onClick={handleOpenMonthCalendar}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-display font-bold text-[11px] transition-transform active:scale-95 cursor-pointer"
            style={{
              backgroundColor: activeTheme.pillSoftBg,
              color: activeTheme.accent,
              border: `1px solid ${activeTheme.pillSoftBorder}`,
            }}
          >
            <CalendarIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Buka Kalender 1 Bulan</span>
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5 text-center tabular-nums">
          <div className="rounded-[16px] py-2 px-1 bg-[#FFE4EE] border border-[#FBCFE8]">
            <div className="flex justify-center mb-0.5">
              <ShiftIcon kind="lembur" size={18} />
            </div>
            <div className="font-display font-extrabold text-sm text-[#9F1239] leading-tight">
              {stats.lembur}x
            </div>
            <div className="text-[10px] font-bold text-[#9F1239]/85 leading-tight">Lembur</div>
          </div>

          <div className="rounded-[16px] py-2 px-1 bg-[#FEF3C7] border border-[#FDE68A]">
            <div className="flex justify-center mb-0.5">
              <ShiftIcon kind="pagi" size={18} />
            </div>
            <div className="font-display font-extrabold text-sm text-[#92400E] leading-tight">
              {stats.pagi}x
            </div>
            <div className="text-[10px] font-bold text-[#92400E]/85 leading-tight">Pagi</div>
          </div>

          <div className="rounded-[16px] py-2 px-1 bg-[#F3E8FF] border border-[#DDD6FE]">
            <div className="flex justify-center mb-0.5">
              <ShiftIcon kind="sore" size={18} />
            </div>
            <div className="font-display font-extrabold text-sm text-[#6B21A8] leading-tight">
              {stats.sore}x
            </div>
            <div className="text-[10px] font-bold text-[#6B21A8]/85 leading-tight">Sore</div>
          </div>

          <div className="rounded-[16px] py-2 px-1 bg-[#DCFCE7] border border-[#A7F3D0]">
            <div className="flex justify-center mb-0.5">
              <ShiftIcon kind="cuti" size={18} />
            </div>
            <div className="font-display font-extrabold text-sm text-[#166534] leading-tight">
              {stats.cutiOff}x
            </div>
            <div className="text-[10px] font-bold text-[#166534]/85 leading-tight truncate">
              Cuti/Libur
            </div>
          </div>
        </div>
      </section>

      {/* 5. Quick Shortcut to Peek Coworkers */}
      {!isPeekMode && onGoToPeekTab && (
        <section
          aria-label="Pintasan Intip Perawat Lain"
          className="rounded-[24px] p-3.5 flex items-center justify-between gap-3"
          style={{
            backgroundColor: activeTheme.surfaceBg,
            border: `1.5px solid ${activeTheme.borderCard}`,
            boxShadow: activeTheme.tonalShadow,
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/assets/kawaii/usagi-sunny.webp"
              alt=""
              aria-hidden="true"
              className="w-10 h-10 object-contain shrink-0"
            />
            <div className="min-w-0">
              <div
                className="font-display font-bold text-xs sm:text-sm"
                style={{ color: activeTheme.textPrimary }}
              >
                Intip jadwal teman perawat lain?
              </div>
              <p
                className="text-[11px] truncate"
                style={{ color: activeTheme.textMuted }}
              >
                Lihat {Math.max(0, book.allNurses.length - 1)} rekan asisten &amp; siapa yang lembur hari ini
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToPeekTab}
            className="shrink-0 inline-flex items-center gap-1 rounded-full px-3.5 py-2 font-display font-bold text-xs text-white transition-transform active:scale-95 cursor-pointer"
            style={{
              background: activeTheme.buttonGradient,
              boxShadow: activeTheme.buttonShadow,
            }}
          >
            <span>Intip</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>
      )}
    </div>
  );
};
