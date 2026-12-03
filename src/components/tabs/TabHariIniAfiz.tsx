import React, { useMemo, useState } from 'react';
import { Bell, Calendar as CalendarIcon, ArrowRight } from 'lucide-react';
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
  const [onlyOvertimeFilter, setOnlyOvertimeFilter] = useState(false);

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
    () => getNurseDayView(book, selectedDate, selectedNurse, swaps),
    [book, selectedDate, selectedNurse, swaps]
  );

  const activeTheme = propTheme || getShiftTheme(currentSummary.status);

  const countdown = useMemo(
    () => getNextDayOffCountdown(book, selectedNurse, selectedDate, swaps),
    [book, selectedNurse, selectedDate, swaps]
  );

  const stats = useMemo(() => {
    let pagi = 0;
    let sore = 0;
    let lembur = 0;
    let cuti = 0;
    for (const d of sortedDates) {
      if (book.dates[d].isSunday) continue;
      const st = nurseAllDays[d]?.status;
      if (st === 'LEMBUR_2_SLOT') lembur++;
      else if (st === 'REGULER_PAGI') pagi++;
      else if (st === 'REGULER_SORE') sore++;
      else if (st === 'CUTI_LP') cuti++;
    }
    return { pagi, sore, lembur, cuti };
  }, [sortedDates, book.dates, nurseAllDays]);

  const handleJumpOffset = (offsetDays: number) => {
    const now = new Date();
    now.setDate(now.getDate() + offsetDays);
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const targetISO = `${yyyy}-${mm}-${dd}`;
    if (book.dates[targetISO]) {
      setOnlyOvertimeFilter(false);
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

      {/* 4. Compact Monthly Shift Map */}
      <section
        aria-label="Kalender Bulanan Visual"
        className="rounded-[24px] p-4"
        style={{
          background: 'linear-gradient(180deg, #FFFFFF 0%, #FFFDFD 100%)',
          border: '1.5px solid rgba(255, 255, 255, 0.95)',
          boxShadow: activeTheme.tonalShadow,
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4" style={{ color: activeTheme.accent }} />
            <h2
              className="font-display text-sm font-bold"
              style={{ color: activeTheme.textPrimary }}
            >
              Peta Dinas {selectedNurse}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1 text-[10px] font-display font-bold">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFE4EE] text-[#E11D48] px-2 py-0.5">
              <ShiftIcon kind="lembur" size={14} />
              <span>{stats.lembur}x</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] text-[#D97706] px-2 py-0.5">
              <ShiftIcon kind="pagi" size={14} />
              <span>{stats.pagi}x</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F3E8FF] text-[#7E22CE] px-2 py-0.5">
              <ShiftIcon kind="sore" size={14} />
              <span>{stats.sore}x</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] text-[#15803D] px-2 py-0.5">
              <ShiftIcon kind="cuti" size={14} />
              <span>{stats.cuti}x</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5">
          {sortedDates.map((dISO) => {
            const sum = nurseAllDays[dISO];
            if (!sum) return null;
            const ddNum = parseInt(dISO.split('-')[2], 10);
            const isSelected = dISO === selectedDate;
            const dayTheme = getShiftTheme(sum.status);

            let statusLabel = 'Off';
            if (sum.isSunday) {
              statusLabel = 'Mgg';
            } else if (sum.status === 'LEMBUR_2_SLOT') {
              statusLabel = '2 Slot';
            } else if (sum.status === 'REGULER_PAGI' || sum.status === 'REGULER_SORE') {
              statusLabel = sum.slots[0]?.effectiveTime || '';
            } else if (sum.status === 'CUTI_LP') {
              statusLabel = 'Cuti';
            }

            return (
              <button
                key={dISO}
                type="button"
                onClick={() => onSelectDate(dISO)}
                className="rounded-xl p-1.5 text-center transition-transform active:scale-95 cursor-pointer"
                style={{
                  background: isSelected
                    ? activeTheme.buttonGradient
                    : sum.isSunday
                    ? 'rgba(255,255,255,0.55)'
                    : dayTheme.pillSoftBg,
                  color: isSelected ? '#FFFFFF' : dayTheme.textPrimary,
                  border: isSelected
                    ? `1.5px solid ${activeTheme.accent}`
                    : `1px solid ${dayTheme.pillSoftBorder}`,
                  opacity: sum.isSunday && !isSelected ? 0.65 : 1,
                }}
              >
                <div className="text-[9px] font-bold opacity-85 leading-none">
                  {sum.dayNameID.slice(0, 3)}
                </div>
                <div className="font-display font-bold text-xs tabular-nums mt-0.5">
                  {ddNum}
                </div>
                <div className="text-[9px] font-bold truncate leading-tight tabular-nums">
                  {statusLabel}
                </div>
              </button>
            );
          })}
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
