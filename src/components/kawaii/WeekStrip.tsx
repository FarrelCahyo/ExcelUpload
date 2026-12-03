import React, { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { NurseDaySummary } from '../../types/schedule';
import { getStatusDotColor, ShiftThemeToken } from '../../theme/shiftThemes';
import { ShiftIcon } from './ShiftIcon';

interface WeekStripProps {
  dates: string[];
  selectedDate: string;
  onSelectDate: (dateISO: string) => void;
  nurseAllDays: Record<string, NurseDaySummary>;
  theme: ShiftThemeToken;
  overtimeCount: number;
  onlyOvertimeFilter: boolean;
  onToggleOvertimeFilter: () => void;
  onJumpToday: () => void;
  onJumpTomorrow: () => void;
}

export const WeekStrip: React.FC<WeekStripProps> = ({
  dates,
  selectedDate,
  onSelectDate,
  nurseAllDays,
  theme,
  overtimeCount,
  onlyOvertimeFilter,
  onToggleOvertimeFilter,
  onJumpToday,
  onJumpTomorrow,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const isFirstMountRef = useRef(true);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const container = scrollRef.current;
    const btn = buttonRefs.current[selectedDate];
    if (!container || !btn) return;

    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
    const rawTarget = btn.offsetLeft - container.clientWidth / 2 + btn.clientWidth / 2;
    const targetLeft = Math.min(maxScroll > 0 ? maxScroll : Math.max(0, rawTarget), Math.max(0, rawTarget));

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

  return (
    <section aria-label="Pemilih Tanggal Mingguan" className="space-y-2.5">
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

      {/* Horizontal Swipeable Tactile Plush 3D Date Strip (horizontal-only scroll, never shifts window.scrollY) */}
      <div
        ref={scrollRef}
        data-testid="week-strip-scroll"
        className="relative flex items-center gap-1.5 overflow-x-auto overflow-y-hidden touch-pan-x overscroll-x-contain no-scrollbar pt-2 pb-2 px-0.5"
      >
        {dates.map((dISO) => {
          const sum = nurseAllDays[dISO];
          const isSelected = dISO === selectedDate;
          const ddNum = parseInt(dISO.split('-')[2], 10);
          const dayShort = (sum?.dayNameID || '').slice(0, 3).toUpperCase();
          const dotColor = sum ? getStatusDotColor(sum.status) : '#CBD5E1';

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
              className="shrink-0 min-w-[47px] rounded-[16px] pt-[7px] pb-1.5 px-1 flex flex-col items-center justify-center gap-[1px] cursor-pointer"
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
                      background: theme.pillPlushBg,
                      color: theme.textPrimary,
                      border: '1.5px solid rgba(255, 255, 255, 0.92)',
                      boxShadow: `inset 0 2px 3px rgba(255, 255, 255, 0.95), 0 4px 10px ${theme.cardGlow}`,
                    }
              }
            >
              <span
                className="text-[9.5px] font-bold tracking-[0.03em] leading-none"
                style={{ color: isSelected ? 'rgba(255, 255, 255, 0.94)' : theme.textMuted }}
              >
                {dayShort}
              </span>
              <span className="font-display font-extrabold text-[16px] leading-[1.15] tabular-nums mt-0.5">
                {ddNum}
              </span>
              <span
                aria-hidden="true"
                className="w-[5px] h-[5px] rounded-full mt-0.5"
                style={{
                  backgroundColor: isSelected ? '#FFFFFF' : dotColor,
                }}
              />
            </motion.button>
          );
        })}
      </div>
    </section>
  );
};
