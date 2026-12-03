import React, { useEffect, useRef } from 'react';
import { Sparkles } from 'lucide-react';
import { NurseDaySummary } from '../../types/schedule';
import { getStatusDotColor, ShiftThemeToken } from '../../theme/shiftThemes';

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
  const selectedRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (selectedRef.current && typeof selectedRef.current.scrollIntoView === 'function') {
      selectedRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [selectedDate]);

  return (
    <section aria-label="Pemilih Tanggal Mingguan" className="space-y-2">
      {/* Quick Actions Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onJumpToday}
            className="rounded-full px-3 py-1 font-display font-bold text-[11px] transition-transform active:scale-95 cursor-pointer"
            style={{
              backgroundColor: theme.pillSoftBg,
              color: theme.textPrimary,
              border: `1px solid ${theme.borderCard}`,
            }}
          >
            Hari Ini
          </button>
          <button
            type="button"
            onClick={onJumpTomorrow}
            className="rounded-full px-3 py-1 font-display font-bold text-[11px] transition-transform active:scale-95 cursor-pointer"
            style={{
              backgroundColor: theme.surfaceBg,
              color: theme.textMuted,
              border: `1px solid ${theme.borderCard}`,
            }}
          >
            Besok →
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleOvertimeFilter}
          className="inline-flex items-center gap-1 rounded-full px-3 py-1 font-display font-bold text-[11px] transition-transform active:scale-95 cursor-pointer"
          style={
            onlyOvertimeFilter
              ? {
                  backgroundColor: '#E11D48',
                  color: '#FFFFFF',
                  boxShadow: '0 6px 14px -4px rgba(225, 29, 72, 0.35)',
                }
              : {
                  backgroundColor: '#FFE4EE',
                  color: '#9F1239',
                  border: '1px solid #FBCFE8',
                }
          }
        >
          <Sparkles className="w-3 h-3" />
          <span>Lembur ({overtimeCount})</span>
        </button>
      </div>

      {/* Horizontal Swipeable 7-Day Date Strip */}
      <div
        ref={scrollRef}
        className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 px-0.5 snap-x snap-mandatory"
      >
        {dates.map((dISO) => {
          const sum = nurseAllDays[dISO];
          const isSelected = dISO === selectedDate;
          const ddNum = parseInt(dISO.split('-')[2], 10);
          const dayShort = (sum?.dayNameID || '').slice(0, 3);
          const dotColor = sum ? getStatusDotColor(sum.status) : '#CBD5E1';

          return (
            <button
              key={dISO}
              ref={isSelected ? selectedRef : undefined}
              type="button"
              onClick={() => onSelectDate(dISO)}
              aria-pressed={isSelected}
              className="snap-center shrink-0 min-w-[48px] rounded-2xl py-2 px-2 flex flex-col items-center justify-center transition-all duration-200 active:scale-95 cursor-pointer"
              style={
                isSelected
                  ? {
                      backgroundColor: theme.highlight,
                      color: '#FFFFFF',
                      boxShadow: theme.buttonShadow,
                      transform: 'translateY(-1px)',
                    }
                  : {
                      backgroundColor: theme.surfaceBg,
                      color: theme.textPrimary,
                      border: `1px solid ${theme.borderCard}`,
                    }
              }
            >
              <span
                className="text-[10px] font-bold uppercase leading-none"
                style={{ color: isSelected ? 'rgba(255,255,255,0.9)' : theme.textMuted }}
              >
                {dayShort}
              </span>
              <span className="font-display font-bold text-[15px] leading-tight tabular-nums mt-1">
                {ddNum}
              </span>
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full mt-1"
                style={{
                  backgroundColor: isSelected ? '#FFFFFF' : dotColor,
                }}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
};
