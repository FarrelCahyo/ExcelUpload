import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { DayOffCountdown } from '../../types/schedule';
import { ShiftThemeToken } from '../../theme/shiftThemes';

interface MilkCountdownWidgetProps {
  countdown: DayOffCountdown | null;
  theme: ShiftThemeToken;
}

const BUBBLE_SPAWNS = [
  { x: -7, delay: 0, size: 6 },
  { x: 2, delay: 0.08, size: 8 },
  { x: 9, delay: 0.14, size: 5 },
];

export const MilkCountdownWidget: React.FC<MilkCountdownWidgetProps> = ({
  countdown,
  theme,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [shakeCount, setShakeCount] = useState(0);

  const topText = countdown
    ? countdown.isTodayOff
      ? 'Hari ini'
      : `${countdown.days} hari`
    : 'Aktif';
  const bottomText = countdown
    ? countdown.isTodayOff
      ? 'libur/cuti!'
      : 'lagi libur'
    : 'semangat!';

  return (
    <motion.button
      type="button"
      onClick={() => setShakeCount((c) => c + 1)}
      whileTap={shouldReduceMotion ? undefined : { scale: 0.95 }}
      aria-label={`Botol Susu Stroberi Countdown: ${topText} ${bottomText}`}
      data-testid="milk-bottle-widget"
      className="relative shrink-0 inline-flex items-center gap-2 rounded-[18px] px-2.5 py-1.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4D79]"
      style={{
        backgroundColor: theme.pillSoftBg,
        border: `1px solid ${theme.pillSoftBorder}`,
      }}
    >
      {/* 3 Rising Pink Bubbles on Tap */}
      <AnimatePresence>
        {shakeCount > 0 && !shouldReduceMotion && (
          <div
            key={`bubbles-${shakeCount}`}
            aria-hidden="true"
            className="absolute left-6 top-0 pointer-events-none"
          >
            {BUBBLE_SPAWNS.map((b, i) => (
              <motion.span
                key={i}
                initial={{ opacity: 0, scale: 0.5, x: b.x, y: 4 }}
                animate={{ opacity: [0, 0.95, 0], scale: [0.6, 1.15, 0.85], y: -26 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.75, delay: b.delay, ease: 'easeOut' }}
                className="absolute rounded-full"
                style={{
                  width: b.size,
                  height: b.size,
                  backgroundColor: theme.ribbon,
                  border: `1px solid ${theme.accent}`,
                }}
              />
            ))}
          </div>
        )}
      </AnimatePresence>

      <motion.img
        key={`bottle-${shakeCount}`}
        src="/assets/kawaii/milk-bottle.webp"
        alt="Botol Susu Stroberi Countdown"
        width={46}
        height={46}
        animate={
          !shouldReduceMotion && shakeCount > 0
            ? { rotate: [0, -10, 10, -6, 5, 0], scale: [1, 1.08, 1] }
            : undefined
        }
        transition={{ duration: 0.45, ease: 'easeInOut' }}
        className="animate-milk-float w-11 h-11 object-contain shrink-0 pointer-events-none"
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
    </motion.button>
  );
};
