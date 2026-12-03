import React from 'react';
import { DayOffCountdown } from '../../types/schedule';
import { ShiftThemeToken } from '../../theme/shiftThemes';

interface MilkCountdownWidgetProps {
  countdown: DayOffCountdown | null;
  theme: ShiftThemeToken;
}

export const MilkCountdownWidget: React.FC<MilkCountdownWidgetProps> = ({
  countdown,
  theme,
}) => {
  const topText = countdown
    ? countdown.isTodayOff
      ? 'Hari ini'
      : `${countdown.days} hari`
    : 'Aktif';
  const bottomText = countdown
    ? countdown.isTodayOff
      ? 'libur/cuti!'
      : 'lagi libur'
    : 'terus semangatt';

  return (
    <div
      className="shrink-0 inline-flex items-center gap-2 rounded-[16px] px-2.5 py-1.5"
      style={{
        backgroundColor: theme.pillSoftBg,
        border: `1px solid ${theme.pillSoftBorder}`,
      }}
    >
      <img
        src="/assets/kawaii/milk-bottle.webp"
        alt="Botol Susu Stroberi Countdown"
        width={34}
        height={34}
        className="animate-milk-float w-8 h-8 object-contain shrink-0"
      />
      <div className="leading-tight text-left pr-0.5">
        <div
          className="font-display font-bold text-xs tabular-nums"
          style={{ color: theme.accent }}
        >
          {topText}
        </div>
        <div
          className="text-[10px] font-semibold"
          style={{ color: theme.textMuted }}
        >
          {bottomText}
        </div>
      </div>
    </div>
  );
};
