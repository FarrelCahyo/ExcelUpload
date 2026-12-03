import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { DayOffCountdown } from '../../types/schedule';
import { ShiftThemeToken } from '../../theme/shiftThemes';

interface MilkCountdownWidgetProps {
  countdown: DayOffCountdown | null;
  theme: ShiftThemeToken;
}

const BUBBLE_SPAWNS = [
  { x: 14, delay: 0, size: 7 },
  { x: 24, delay: 0.08, size: 9 },
  { x: 34, delay: 0.14, size: 6 },
];

export const MilkCountdownWidget: React.FC<MilkCountdownWidgetProps> = ({
  countdown,
  theme,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [shakeCount, setShakeCount] = useState(0);

  const isOffToday = Boolean(countdown?.isTodayOff);
  const topText = countdown
    ? isOffToday
      ? 'Libur!'
      : `${countdown.days}`
    : 'Aktif';
  const bottomText = countdown
    ? isOffToday
      ? 'hari ini libur!'
      : 'hari lagi libur'
    : 'semangat!';

  return (
    <motion.button
      type="button"
      onClick={() => setShakeCount((c) => c + 1)}
      whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
      aria-label={`Botol Susu Stroberi Countdown: ${countdown && !isOffToday ? `${countdown.days} hari lagi libur` : 'Hari ini libur/cuti!'}`}
      data-testid="milk-bottle-widget"
      className="relative shrink-0 inline-flex items-center gap-1.5 rounded-[18px] py-0.5 px-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4D79]"
      style={{
        backgroundColor: 'transparent',
      }}
    >
      {/* Rising Pink Bubbles on Tap */}
      <AnimatePresence>
        {shakeCount > 0 && !shouldReduceMotion && (
          <div
            key={`bubbles-${shakeCount}`}
            aria-hidden="true"
            className="absolute left-0 top-1 pointer-events-none"
          >
            {BUBBLE_SPAWNS.map((b, i) => (
              <motion.span
                key={i}
                initial={{ opacity: 0, scale: 0.5, x: b.x, y: 2 }}
                animate={{ opacity: [0, 0.95, 0], scale: [0.6, 1.2, 0.9], y: -30 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.78, delay: b.delay, ease: 'easeOut' }}
                className="absolute rounded-full"
                style={{
                  width: b.size,
                  height: b.size,
                  backgroundColor: 'rgba(255, 130, 175, 0.88)',
                  border: '1px solid #FFFFFF',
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
        width={48}
        height={48}
        animate={
          !shouldReduceMotion && shakeCount > 0
            ? { rotate: [0, -12, 11, -7, 4, 0], scale: [1, 1.08, 1] }
            : undefined
        }
        transition={{ duration: 0.5, ease: 'easeInOut' }}
        className="animate-milk-float w-12 h-12 object-contain shrink-0 pointer-events-none drop-shadow-[0_5px_8px_rgba(236,72,153,0.18)]"
      />

      <div className="text-center leading-[1.05] min-w-[44px]">
        {isOffToday ? (
          <img
            src="/assets/kawaii/dayoff-pillow.webp"
            alt="Libur"
            className="w-7 h-7 object-contain mx-auto mb-0.5 pointer-events-none"
          />
        ) : (
          <span
            className="block font-display font-extrabold text-[22px] tabular-nums"
            style={{ color: theme.textPrimary }}
          >
            {topText}
          </span>
        )}
        <span
          className="block text-[9.5px] font-bold leading-tight max-w-[52px]"
          style={{ color: theme.textMuted }}
        >
          {bottomText}
        </span>
      </div>
    </motion.button>
  );
};
