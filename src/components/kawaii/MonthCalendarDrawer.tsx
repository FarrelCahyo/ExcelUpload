import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { DailyStatus, NurseDaySummary } from '../../types/schedule';
import { ShiftThemeToken } from '../../theme/shiftThemes';
import { getShiftIconKind, ShiftIcon } from './ShiftIcon';
import { formatFullDateID, formatMonthYearID } from '../../utils/dateFormat';

const WEEKDAYS_MON_FIRST = ['SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB', 'MIN'];

export function getGummyTileAppearance(status: DailyStatus): {
  background: string;
  borderColor: string;
  textColor: string;
  shadow: string;
} {
  switch (status) {
    case 'REGULER_PAGI':
      return {
        background: 'linear-gradient(180deg, #FFF5EB 0%, #FFE1C6 100%)',
        borderColor: '#FFFFFF',
        textColor: '#6D3410',
        shadow: 'inset 0 2px 4px rgba(255,255,255,0.95), inset 0 -3px 5px rgba(245,158,11,0.18), 0 4px 10px rgba(232,93,117,0.12)',
      };
    case 'REGULER_SORE':
      return {
        background: 'linear-gradient(180deg, #F8F0FF 0%, #EAD6FF 100%)',
        borderColor: '#FFFFFF',
        textColor: '#421D52',
        shadow: 'inset 0 2px 4px rgba(255,255,255,0.95), inset 0 -3px 5px rgba(168,85,247,0.18), 0 4px 10px rgba(147,72,216,0.12)',
      };
    case 'LEMBUR_2_SLOT':
      return {
        background: 'linear-gradient(180deg, #FFEBF2 0%, #FFCDE0 100%)',
        borderColor: '#FFFFFF',
        textColor: '#4A1525',
        shadow: 'inset 0 2px 4px rgba(255,255,255,0.95), inset 0 -3px 5px rgba(255,70,119,0.20), 0 4px 10px rgba(244,114,182,0.18)',
      };
    case 'CUTI_LP':
    case 'LIBUR_OFF':
    default:
      return {
        background: 'linear-gradient(180deg, #ECFBF3 0%, #CEEFDD 100%)',
        borderColor: '#FFFFFF',
        textColor: '#1E4D3B',
        shadow: 'inset 0 2px 4px rgba(255,255,255,0.95), inset 0 -3px 5px rgba(45,147,108,0.16), 0 4px 10px rgba(45,147,108,0.12)',
      };
  }
}

interface MonthCalendarDrawerProps {
  isOpen: boolean;
  availableDates: string[];
  selectedDate: string;
  nurseAllDays: Record<string, NurseDaySummary>;
  theme: ShiftThemeToken;
  onSelectDate: (dateISO: string) => void;
  onClose: () => void;
}

export const MonthCalendarDrawer: React.FC<MonthCalendarDrawerProps> = ({
  isOpen,
  availableDates,
  selectedDate,
  nurseAllDays,
  theme,
  onSelectDate,
  onClose,
}) => {
  const shouldReduceMotion = useReducedMotion();

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    for (const d of availableDates) {
      set.add(d.slice(0, 7));
    }
    return Array.from(set).sort();
  }, [availableDates]);

  const initialMonthKey = selectedDate ? selectedDate.slice(0, 7) : availableMonths[0] || '';
  const [viewMonthKey, setViewMonthKey] = useState<string>(initialMonthKey);

  useEffect(() => {
    if (isOpen && selectedDate) {
      setViewMonthKey(selectedDate.slice(0, 7));
    }
  }, [isOpen, selectedDate]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const monthStats = useMemo(() => {
    let lembur = 0;
    let pagi = 0;
    let sore = 0;
    let cutiOff = 0;
    for (const d of availableDates) {
      const st = nurseAllDays[d]?.status;
      if (st === 'LEMBUR_2_SLOT') lembur += 1;
      else if (st === 'REGULER_PAGI') pagi += 1;
      else if (st === 'REGULER_SORE') sore += 1;
      else if (st === 'CUTI_LP' || st === 'LIBUR_OFF') cutiOff += 1;
    }
    return { lembur, pagi, sore, cutiOff };
  }, [availableDates, nurseAllDays]);

  const activeMonthKey = availableMonths.includes(viewMonthKey)
    ? viewMonthKey
    : availableMonths[0] || selectedDate.slice(0, 7);

  const monthCells = useMemo(() => {
    if (!activeMonthKey || !activeMonthKey.includes('-')) return [];
    const [yearStr, monthStr] = activeMonthKey.split('-');
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    if (Number.isNaN(year) || Number.isNaN(month)) return [];

    const daysInMonth = new Date(year, month, 0).getDate();
    // Convert Sunday=0..Saturday=6 into Monday-first index 0..6
    const firstWeekdayMonFirst = (new Date(year, month - 1, 1).getDay() + 6) % 7;

    const cells: Array<{
      key: string;
      dayNumber: number | null;
      dateISO: string | null;
      summary: NurseDaySummary | null;
    }> = [];

    for (let i = 0; i < firstWeekdayMonFirst; i += 1) {
      cells.push({ key: `pad-${i}`, dayNumber: null, dateISO: null, summary: null });
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const dd = String(day).padStart(2, '0');
      const dISO = `${yearStr}-${monthStr}-${dd}`;
      cells.push({
        key: dISO,
        dayNumber: day,
        dateISO: dISO,
        summary: nurseAllDays[dISO] ?? null,
      });
    }

    return cells;
  }, [activeMonthKey, nurseAllDays]);

  const monthIdx = availableMonths.indexOf(activeMonthKey);
  const canPrevMonth = monthIdx > 0;
  const canNextMonth = monthIdx !== -1 && monthIdx < availableMonths.length - 1;
  const monthLabel = activeMonthKey ? formatMonthYearID(`${activeMonthKey}-01`) : '';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="month-calendar-drawer"
          id="month-calendar-drawer"
          data-testid="month-calendar-drawer"
          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.98 }}
          animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          exit={
            shouldReduceMotion
              ? { opacity: 0 }
              : { opacity: 0, y: -8, scale: 0.98, transition: { duration: 0.16, ease: 'easeOut' } }
          }
          transition={
            shouldReduceMotion
              ? { duration: 0.1 }
              : { type: 'spring', stiffness: 360, damping: 26 }
          }
          className="rounded-[24px] p-3.5"
          style={{
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FFF7FA 100%)',
            border: '2px solid rgba(255, 255, 255, 0.96)',
            boxShadow: theme.tonalShadow,
          }}
        >
          {availableMonths.length > 1 && (
            <div className="flex items-center justify-between gap-2 mb-2.5 px-1">
              <button
                type="button"
                disabled={!canPrevMonth}
                onClick={() => canPrevMonth && setViewMonthKey(availableMonths[monthIdx - 1])}
                aria-label="Bulan sebelumnya"
                className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-white/90 disabled:opacity-35 cursor-pointer"
                style={{
                  color: theme.textPrimary,
                  boxShadow: `0 3px 8px ${theme.cardGlow}`,
                }}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span
                className="font-display font-extrabold text-xs tracking-wide"
                style={{ color: theme.textPrimary }}
              >
                {monthLabel}
              </span>
              <button
                type="button"
                disabled={!canNextMonth}
                onClick={() => canNextMonth && setViewMonthKey(availableMonths[monthIdx + 1])}
                aria-label="Bulan berikutnya"
                className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-white/90 disabled:opacity-35 cursor-pointer"
                style={{
                  color: theme.textPrimary,
                  boxShadow: `0 3px 8px ${theme.cardGlow}`,
                }}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Monday-First Weekday Headers */}
          <div className="grid grid-cols-7 gap-1.5 mb-2 text-center">
            {WEEKDAYS_MON_FIRST.map((day) => (
              <span
                key={day}
                className="text-[10px] font-display font-extrabold tracking-wide"
                style={{ color: theme.textMuted }}
              >
                {day}
              </span>
            ))}
          </div>

          {/* Monthly Sticker Tiles Grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {monthCells.map((cell) => {
              if (!cell.dayNumber || !cell.dateISO) {
                return <div key={cell.key} aria-hidden="true" className="h-[52px]" />;
              }

              const inFile = Boolean(cell.summary);
              if (!inFile || !cell.summary) {
                return (
                  <div
                    key={cell.key}
                    aria-disabled="true"
                    className="h-[52px] rounded-[14px] flex flex-col items-center justify-center opacity-40 select-none"
                    style={{
                      backgroundColor: '#F7F1F4',
                      border: '1px solid rgba(255, 255, 255, 0.85)',
                      color: theme.textMuted,
                    }}
                  >
                    <span className="font-display font-bold text-xs tabular-nums">
                      {cell.dayNumber}
                    </span>
                  </div>
                );
              }

              const isSelected = cell.dateISO === selectedDate;
              const tileLook = getGummyTileAppearance(cell.summary.status);
              const iconKind = getShiftIconKind(cell.summary.status);

              return (
                <motion.button
                  key={cell.key}
                  type="button"
                  data-drawer-date={cell.dateISO}
                  aria-pressed={isSelected}
                  aria-label={`Pilih ${formatFullDateID(cell.dateISO, cell.summary.dayNameID)}`}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.91 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                  onClick={() => {
                    onSelectDate(cell.dateISO!);
                    onClose();
                  }}
                  className="h-[52px] rounded-[14px] px-1 py-1 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                  style={
                    isSelected
                      ? {
                          background: theme.buttonGradient,
                          color: '#FFFFFF',
                          border: '2px solid #FFFFFF',
                          boxShadow: `0 0 0 2px ${theme.accent}, inset 0 2px 4px rgba(255,255,255,0.55), 0 6px 14px ${theme.cardGlow}`,
                        }
                      : {
                          background: tileLook.background,
                          color: tileLook.textColor,
                          border: `1.5px solid ${tileLook.borderColor}`,
                          boxShadow: tileLook.shadow,
                        }
                  }
                >
                  <span className="font-display font-extrabold text-[12px] leading-none tabular-nums">
                    {cell.dayNumber}
                  </span>
                  <span
                    className={`inline-flex items-center justify-center rounded-full ${
                      isSelected ? 'bg-white/92 p-0.5 shadow-sm' : ''
                    }`}
                  >
                    <ShiftIcon kind={iconKind} size={isSelected ? 15 : 18} />
                  </span>
                </motion.button>
              );
            })}
          </div>

          {/* Compact Shift Legend with Consistent Counts */}
          <div
            className="mt-3 pt-2.5 border-t flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] font-display font-bold tabular-nums"
            style={{ borderColor: theme.slotBorder, color: theme.textMuted }}
          >
            <span className="inline-flex items-center gap-1">
              <ShiftIcon kind="pagi" size={14} />
              <span>Pagi {monthStats.pagi}x</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <ShiftIcon kind="sore" size={14} />
              <span>Sore {monthStats.sore}x</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <ShiftIcon kind="lembur" size={14} />
              <span>Lembur {monthStats.lembur}x</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <ShiftIcon kind="cuti" size={14} />
              <span>Cuti/Libur {monthStats.cutiOff}x</span>
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
