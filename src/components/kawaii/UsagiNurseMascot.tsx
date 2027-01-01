import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import confetti from 'canvas-confetti';
import { ShiftThemeToken } from '../../theme/shiftThemes';
import { pickRandomUsagiQuote } from '../../data/usagiQuotes';

interface UsagiNurseMascotProps {
  theme: ShiftThemeToken;
  nurseName?: string;
  size?: number;
  className?: string;
  initialShowBubble?: boolean;
  externalStreak?: number;
  onIncrementStreak?: () => void;
}

const PETTING_PARTICLES = [
  { x: -34, y: -44, delay: 0.0, size: 18, asset: '/assets/kawaii/heart-glossy.webp' },
  { x: -12, y: -56, delay: 0.07, size: 19, asset: '/assets/kawaii/strawberry-glossy.webp' },
  { x: 16, y: -50, delay: 0.04, size: 16, asset: '/assets/kawaii/heart-glossy.webp' },
  { x: 32, y: -38, delay: 0.11, size: 17, asset: '/assets/kawaii/strawberry-glossy.webp' },
  { x: 2, y: -64, delay: 0.14, size: 15, asset: '/assets/kawaii/heart-glossy.webp' },
];

export const UsagiNurseMascot: React.FC<UsagiNurseMascotProps> = ({
  theme,
  nurseName = 'Afiz',
  size = 136,
  className = '',
  initialShowBubble = false,
  externalStreak,
  onIncrementStreak,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [tapCount, setTapCount] = useState(0);
  const [localStreak, setLocalStreak] = useState(0);
  const [showBubble, setShowBubble] = useState(initialShowBubble);
  const [showBlushBurst, setShowBlushBurst] = useState(false);
  const [quote, setQuote] = useState(() => pickRandomUsagiQuote(theme.mood));
  const hideTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const streakTimerRef = useRef<number | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const effectiveStreak = externalStreak !== undefined ? externalStreak : localStreak;

  useEffect(() => {
    setQuote(pickRandomUsagiQuote(theme.mood));
  }, [theme.mood]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
      if (streakTimerRef.current) window.clearTimeout(streakTimerRef.current);
    };
  }, []);

  const isBlushOverload = effectiveStreak >= 3;

  const handleTap = () => {
    const nextStreak = effectiveStreak + 1;
    const overloadNow = nextStreak >= 3;
    setTapCount((c) => c + 1);
    if (onIncrementStreak) {
      onIncrementStreak();
    } else {
      setLocalStreak(nextStreak);
    }

    const nextQuote = pickRandomUsagiQuote(theme.mood, quote, overloadNow);
    setQuote(
      nurseName.toLowerCase() === 'afiz'
        ? nextQuote
        : nextQuote.replace(/\b(?:Afiz|sayang)\b/gi, nurseName)
    );
    setShowBubble(true);
    setShowBlushBurst(true);

    if (!shouldReduceMotion && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const originX = (rect.left + rect.width / 2) / Math.max(window.innerWidth, 1);
      const originY = (rect.top + rect.height / 3) / Math.max(window.innerHeight, 1);
      try {
        confetti({
          particleCount: overloadNow ? 26 : 12,
          spread: overloadNow ? 75 : 52,
          startVelocity: overloadNow ? 22 : 17,
          scalar: overloadNow ? 0.85 : 0.72,
          ticks: 50,
          origin: { x: originX, y: originY },
          colors: ['#FF4677', '#FF9EB5', '#FFF3D6', '#F48FB1', '#E11D48'],
          disableForReducedMotion: true,
        });
      } catch {
        // Ignore confetti errors in headless/test environments
      }
    }

    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    if (streakTimerRef.current) window.clearTimeout(streakTimerRef.current);

    hideTimerRef.current = window.setTimeout(() => setShowBubble(false), 5200);
    burstTimerRef.current = window.setTimeout(() => setShowBlushBurst(false), 1200);
    if (!onIncrementStreak) {
      // Reset local petting streak automatically after 7s idle when uncontrolled
      streakTimerRef.current = window.setTimeout(() => setLocalStreak(0), 7000);
    }
  };

  return (
    <div className={`relative w-[134px] shrink-0 inline-flex flex-col items-end select-none ${className}`}>
      {/* Interactive 3D Usagi Button (outer button stays stationary for reliable taps) */}
      <motion.button
        ref={btnRef}
        type="button"
        onClick={handleTap}
        aria-label={`Sapa Usagi Berry Nurse (${theme.statusLabel})`}
        data-testid="usagi-mascot-button"
        whileTap={
          shouldReduceMotion
            ? undefined
            : { scaleX: 1.13, scaleY: 0.87 }
        }
        transition={{ type: 'spring', stiffness: 320, damping: 18 }}
        className="relative cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4D79] rounded-full"
        style={{ width: size, height: size }}
      >
        <motion.div
          animate={
            shouldReduceMotion
              ? undefined
              : {
                  y: [0, -6, 0],
                }
          }
          transition={
            shouldReduceMotion
              ? undefined
              : {
                  y: { repeat: Infinity, duration: 3.4, ease: 'easeInOut' },
                }
          }
          className="relative w-full h-full flex items-center justify-center"
        >
          {/* Soft Blush Overload Aura */}
          <AnimatePresence>
            {(showBlushBurst || isBlushOverload) && (
              <motion.span
                key={`glow-${tapCount}`}
                initial={{ opacity: 0, scale: 0.72 }}
                animate={{
                  opacity: isBlushOverload ? 0.95 : 0.75,
                  scale: isBlushOverload ? 1.16 : 1.05,
                }}
                exit={{ opacity: 0, scale: 1.25 }}
                transition={{ duration: 0.45 }}
                className="absolute inset-1 rounded-full pointer-events-none"
                style={{
                  background: `radial-gradient(circle, ${theme.underBounceGlow} 0%, transparent 72%)`,
                }}
              />
            )}
          </AnimatePresence>

          {/* 3D Floating Hearts & Strawberries on Tap */}
          <AnimatePresence>
            {showBlushBurst && !shouldReduceMotion && (
              <div
                key={`particles-${tapCount}`}
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none overflow-visible"
              >
                {PETTING_PARTICLES.slice(0, isBlushOverload ? 5 : 3).map((item, idx) => (
                  <motion.img
                    key={idx}
                    src={item.asset}
                    alt=""
                    initial={{ opacity: 0, scale: 0.5, x: 0, y: 0 }}
                    animate={{
                      opacity: [0, 1, 0],
                      scale: [0.6, 1.18, 0.9],
                      x: item.x,
                      y: item.y,
                    }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.9, delay: item.delay, ease: 'easeOut' }}
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 object-contain"
                    style={{ width: item.size, height: item.size }}
                  />
                ))}
              </div>
            )}
          </AnimatePresence>

          <img
            src={theme.usagiAsset}
            alt={`Usagi Berry Nurse - ${theme.statusLabel}`}
            width={size}
            height={size}
            className="relative z-10 w-full h-full object-contain drop-shadow-[0_10px_14px_rgba(74,21,37,0.14)] pointer-events-none"
          />
        </motion.div>
      </motion.button>

      {/* Independently anchored Love Streak Pill & Speech Bubble (fixed positions, zero layout jump/clipping) */}
      <AnimatePresence>
        {isBlushOverload && (
          <motion.div
            key="love-streak-pill"
            data-testid="usagi-love-streak"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.78, y: 6 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 4 }}
            transition={{ type: 'spring', stiffness: 360, damping: 22 }}
            className="absolute right-[212px] max-[370px]:right-0 top-[calc(100%-6px)] max-[370px]:top-[calc(100%+44px)] z-30 inline-flex items-center gap-1.5 w-auto max-w-none rounded-full px-3.5 py-1.5 text-[11.5px] font-display font-extrabold whitespace-nowrap shrink-0 pointer-events-none"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.96)',
              color: theme.textPrimary,
              border: '1.5px solid #FFFFFF',
              boxShadow: `0 5px 14px ${theme.cardGlow}`,
            }}
          >
            <img
              src="/assets/kawaii/heart-glossy.webp"
              alt=""
              aria-hidden="true"
              className="w-3.5 h-3.5 object-contain shrink-0"
            />
            <span className="tabular-nums">Disayang ×{effectiveStreak}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {showBubble && (
          <motion.div
            key="usagi-speech-bubble"
            data-testid="usagi-speech-bubble"
            role="status"
            aria-live="polite"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.88, y: 6 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 4 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="absolute right-0 top-[calc(100%-8px)] z-30 w-max max-w-[202px] rounded-[18px] px-3 py-1.5 text-[11px] font-bold leading-snug text-center pointer-events-none"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.97)',
              color: theme.textPrimary,
              border: '1.5px solid #FFFFFF',
              boxShadow: `0 6px 16px ${theme.cardGlow}`,
            }}
          >
            {quote}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
