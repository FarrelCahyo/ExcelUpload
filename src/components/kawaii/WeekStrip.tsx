import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { NurseDaySummary } from '../../types/schedule';
import { ShiftThemeToken } from '../../theme/shiftThemes';
import { getShiftIconKind, ShiftIcon } from './ShiftIcon';
import { formatMonthYearID } from '../../utils/dateFormat';
import {
  getGummyTileAppearance,
  MonthCalendarDrawer,
} from './MonthCalendarDrawer';

interface WeekStripProps {
  dates: string[];
  allDates?: string[];
  selectedDate: string;
  onSelectDate: (dateISO: string) => void;
  onSelectDateFromDrawer?: (dateISO: string) => void;
  nurseAllDays: Record<string, NurseDaySummary>;
  theme: ShiftThemeToken;
  overtimeCount: number;
  onlyOvertimeFilter: boolean;
  onToggleOvertimeFilter: () => void;
  onJumpToday: () => void;
  onJumpTomorrow: () => void;
  isMonthOpen?: boolean;
  onToggleMonth?: () => void;
  onSetMonthOpen?: (open: boolean) => void;
}

export const WeekStrip: React.FC<WeekStripProps> = ({
  dates,
  allDates,
  selectedDate,
  onSelectDate,
  onSelectDateFromDrawer,
  nurseAllDays,
  theme,
  overtimeCount,
  onlyOvertimeFilter,
  onToggleOvertimeFilter,
  onJumpToday,
  onJumpTomorrow,
  isMonthOpen: controlledMonthOpen,
  onToggleMonth,
  onSetMonthOpen,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const isFirstMountRef = useRef(true);
  const shouldReduceMotion = useReducedMotion();
  const [internalMonthOpen, setInternalMonthOpen] = useState(false);
  const isMonthOpen = controlledMonthOpen !== undefined ? controlledMonthOpen : internalMonthOpen;

  const setMonthOpen = (next: boolean) => {
    if (onSetMonthOpen) {
      onSetMonthOpen(next);
    } else if (controlledMonthOpen === undefined) {
      setInternalMonthOpen(next);
    }
  };

  const handleToggleMonth = () => {
    if (onToggleMonth) {
      onToggleMonth();
    } else {
      setMonthOpen(!isMonthOpen);
    }
  };

  const monthUniverseDates = useMemo(
    () => (allDates && allDates.length > 0 ? allDates : dates),
    [allDates, dates]
  );

  const monthTitle = useMemo(() => {
    const refISO = selectedDate || monthUniverseDates[0] || '';
    return formatMonthYearID(refISO) || 'Jadwal Bulan Ini';
  }, [selectedDate, monthUniverseDates]);

  const offCount = useMemo(() => {
    let totalOff = 0;
    for (const d of monthUniverseDates) {
      const st = nurseAllDays[d]?.status;
      if (st === 'CUTI_LP' || st === 'LIBUR_OFF') {
        totalOff += 1;
      }
    }
    return totalOff;
  }, [monthUniverseDates, nurseAllDays]);

  useEffect(() => {
    const container = scrollRef.current;
    const btn = buttonRefs.current[selectedDate];
    if (!container || !btn) return;

    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
    const rawTarget = btn.offsetLeft - container.clientWidth / 2 + btn.clientWidth / 2;
    const targetLeft =
      maxScroll > 0 ? Math.min(maxScroll, Math.max(0, rawTarget)) : Math.max(0, rawTarget);

    if (typeof container.scrollTo === 'function') {
      container.scrollTo({
        left: targetLeft,
        behavior: isFirstMountRef.current ? 'auto' : 'smooth',
      });
    } else {
      container.scrollLeft = targetLeft;
    }

    isFirstMountRef.current = false;
  }, [selectedDate, dates.length]);

  const handleDrawerPick = (dISO: string) => {
    if (onSelectDateFromDrawer) {
      onSelectDateFromDrawer(dISO);
    } else {
      onSelectDate(dISO);
    }
  };

  return (
    <section aria-label="Pemilih Tanggal Mingguan" className="space-y-2.5">
      {/* Month Header Bar (Toggles 1-Month Pastel Sticker Calendar Drawer) */}
      <motion.button
        type="button"
        data-testid="month-drawer-toggle"
        aria-expanded={isMonthOpen}
        aria-controls="month-calendar-drawer"
        whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
        onClick={handleToggleMonth}
        className="w-full rounded-full px-3.5 py-2 flex items-center justify-between gap-2 cursor-pointer"
        style={{
          background: 'linear-gradient(180deg, #FFFFFF 0%, #FFF6FA 100%)',
          border: '1.5px solid rgba(255, 255, 255, 0.96)',
          boxShadow: `inset 0 2px 4px #FFFFFF, 0 5px 14px ${theme.cardGlow}`,
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <img
            src="/assets/kawaii/strawberry-glossy.webp"
            alt=""
            aria-hidden="true"
            className="w-5 h-5 object-contain shrink-0"
          />
          <span
            className="font-display font-extrabold text-[13.5px] truncate"
            style={{ color: theme.textPrimary }}
          >
            {monthTitle}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className="rounded-full px-2.5 py-0.5 text-[10px] font-display font-bold whitespace-nowrap tabular-nums"
            style={{
              backgroundColor: theme.pillSoftBg,
              color: theme.textMuted,
              border: `1px solid ${theme.pillSoftBorder}`,
            }}
          >
            {offCount} Cuti/Libur · {overtimeCount} Lembur
          </span>
          <span
            className="w-6 h-6 rounded-full inline-flex items-center justify-center"
            style={{
              backgroundColor: theme.pillSoftBg,
              color: theme.accent,
            }}
          >
            {isMonthOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </span>
        </div>
      </motion.button>

      {/* Expandable 1-Month Calendar Drawer */}
      <MonthCalendarDrawer
        isOpen={isMonthOpen}
        availableDates={monthUniverseDates}
        selectedDate={selectedDate}
        nurseAllDays={nurseAllDays}
        theme={theme}
        onSelectDate={handleDrawerPick}
        onClose={() => setMonthOpen(false)}
      />

      {/* Quick Actions Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <motion.button
            type="button"
            whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
            onClick={onJumpToday}
            className="rounded-full px-3 py-1 font-display font-bold text-[11px] cursor-pointer"
            style={{
              background: theme.pillPlushBg,
              color: theme.textPrimary,
              border: '1.5px solid rgba(255, 255, 255, 0.95)',
              boxShadow: `inset 0 2px 3px rgba(255, 255, 255, 0.95), 0 4px 10px ${theme.cardGlow}`,
            }}
          >
            Hari Ini
          </motion.button>
          <motion.button
            type="button"
            whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
            onClick={onJumpTomorrow}
            className="rounded-full px-3 py-1 font-display font-bold text-[11px] cursor-pointer"
            style={{
              background: theme.pillPlushBg,
              color: theme.textMuted,
              border: '1.5px solid rgba(255, 255, 255, 0.95)',
              boxShadow: `inset 0 2px 3px rgba(255, 255, 255, 0.95), 0 4px 10px ${theme.cardGlow}`,
            }}
          >
            Besok →
          </motion.button>
        </div>

        <motion.button
          type="button"
          whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
          onClick={onToggleOvertimeFilter}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-display font-bold text-[11px] cursor-pointer"
          style={
            onlyOvertimeFilter
              ? {
                  background: 'linear-gradient(180deg, #FF759F 0%, #FF4677 100%)',
                  color: '#FFFFFF',
                  border: '1.5px solid #FFFFFF',
                  boxShadow: 'inset 0 2px 4px rgba(255, 255, 255, 0.45), 0 6px 14px rgba(244, 114, 182, 0.34)',
                }
              : {
                  background: 'linear-gradient(180deg, #FFFDFC 0%, #FFE4EE 100%)',
                  color: '#9F1239',
                  border: '1.5px solid rgba(255, 255, 255, 0.95)',
                  boxShadow: 'inset 0 2px 3px rgba(255, 255, 255, 0.95), 0 4px 10px rgba(244, 114, 182, 0.16)',
                }
          }
        >
          <ShiftIcon kind="lembur" size={16} />
          <span>Lembur ({overtimeCount})</span>
        </motion.button>
      </div>

      {/* Horizontal Swipeable Gummy Desk-Calendar Strip with Soft Left-Right Edge Fades */}
      <div className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-1 left-0 w-3.5 z-10"
          style={{
            background: `linear-gradient(90deg, ${theme.canvasBg} 0%, transparent 100%)`,
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-1 right-0 w-3.5 z-10"
          style={{
            background: `linear-gradient(270deg, ${theme.canvasBg} 0%, transparent 100%)`,
          }}
        />

        <div
          ref={scrollRef}
          data-testid="week-strip-scroll"
          className="relative flex items-center gap-1.5 overflow-x-auto overflow-y-hidden touch-pan-x overscroll-x-contain no-scrollbar pt-2 pb-2 px-1"
        >
          {dates.map((dISO) => {
            const sum = nurseAllDays[dISO];
            const isSelected = dISO === selectedDate;
            const ddNum = parseInt(dISO.split('-')[2], 10);
            const dayShort = (sum?.dayNameID || '').slice(0, 3).toUpperCase();
            const iconKind = getShiftIconKind(sum?.status ?? 'LIBUR_OFF');
            const gummyLook = getGummyTileAppearance(sum?.status ?? 'LIBUR_OFF');

            return (
              <motion.button
                key={dISO}
                ref={(el) => {
                  buttonRefs.current[dISO] = el;
                }}
                type="button"
                onClick={() => onSelectDate(dISO)}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                aria-pressed={isSelected}
                data-date-iso={dISO}
                className="shrink-0 min-w-[50px] rounded-[18px] pt-[7px] pb-1.5 px-1.5 flex flex-col items-center justify-center gap-[2px] cursor-pointer"
                style={
                  isSelected
                    ? {
                        background: theme.buttonGradient,
                        color: '#FFFFFF',
                        border: '2.5px solid #FFFFFF',
                        boxShadow: `inset 0 2px 4px rgba(255, 255, 255, 0.55), 0 6px 16px ${theme.cardGlow}`,
                        transform: 'translateY(-2px)',
                      }
                    : {
                        background: gummyLook.background,
                        color: gummyLook.textColor,
                        border: `1.5px solid ${gummyLook.borderColor}`,
                        boxShadow: gummyLook.shadow,
                      }
                }
              >
                <span
                  className="text-[9.5px] font-bold tracking-[0.03em] leading-none opacity-85"
                  style={{ color: isSelected ? 'rgba(255, 255, 255, 0.95)' : gummyLook.textColor }}
                >
                  {dayShort}
                </span>
                <span className="font-display font-extrabold text-[16px] leading-[1.1] tabular-nums mt-0.5">
                  {ddNum}
                </span>
                <span
                  className={`inline-flex items-center justify-center rounded-full ${
                    isSelected ? 'bg-white/92 p-0.5 shadow-sm' : ''
                  }`}
                >
                  <ShiftIcon kind={iconKind} size={isSelected ? 15 : 16} />
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
