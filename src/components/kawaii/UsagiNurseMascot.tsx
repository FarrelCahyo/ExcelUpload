import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import confetti from 'canvas-confetti';
import { ShiftThemeToken } from '../../theme/shiftThemes';
import { pickRandomUsagiQuote } from '../../data/usagiQuotes';
import { MiniFloatingHeart } from './CoquetteOrnaments';

interface UsagiNurseMascotProps {
  theme: ShiftThemeToken;
  nurseName?: string;
  size?: number;
  className?: string;
  initialShowBubble?: boolean;
}

const HEART_RAIN_OFFSETS = [
  { x: -34, y: -46, delay: 0.0, size: 13 },
  { x: -12, y: -56, delay: 0.08, size: 15 },
  { x: 14, y: -52, delay: 0.05, size: 12 },
  { x: 32, y: -40, delay: 0.12, size: 14 },
  { x: 0, y: -64, delay: 0.16, size: 11 },
];

export const UsagiNurseMascot: React.FC<UsagiNurseMascotProps> = ({
  theme,
  nurseName = 'Afiz',
  size = 122,
  className = '',
  initialShowBubble = false,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [tapCount, setTapCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [showBubble, setShowBubble] = useState(initialShowBubble);
  const [showBlushBurst, setShowBlushBurst] = useState(false);
  const [quote, setQuote] = useState(() => pickRandomUsagiQuote(theme.mood));
  const hideTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const streakTimerRef = useRef<number | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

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

  const isBlushOverload = streak >= 3;

  const handleTap = () => {
    const nextStreak = streak + 1;
    const overloadNow = nextStreak >= 3;
    setTapCount((c) => c + 1);
    setStreak(nextStreak);

    const nextQuote = pickRandomUsagiQuote(theme.mood, quote, overloadNow);
    setQuote(
      nurseName.toLowerCase() === 'afiz'
        ? nextQuote
        : nextQuote.replace(/Afiz|sayang/gi, nurseName)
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
          colors: ['#FF4D79', '#FF9EB5', '#FFF3D6', '#F48FB1', '#E11D48'],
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
    // Reset petting streak automatically after 7s idle
    streakTimerRef.current = window.setTimeout(() => setStreak(0), 7000);
  };

  return (
    <div className={`relative inline-flex items-end select-none ${className}`}>
      {/* Petting Love Streak Badge (Tap 3x+) */}
      <AnimatePresence>
        {isBlushOverload && (
          <motion.div
            key={`streak-${streak}`}
            data-testid="usagi-love-streak"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.7, y: 6 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 20 }}
            className="absolute -top-3 right-0 z-40 rounded-full px-2.5 py-0.5 text-[10px] font-display font-bold text-white whitespace-nowrap pointer-events-none"
            style={{
              background: theme.buttonGradient,
              boxShadow: theme.buttonShadow,
            }}
          >
            Disayang ×{streak} 💕
          </motion.div>
        )}
      </AnimatePresence>

      {/* Speech Bubble to the left of Usagi */}
      <AnimatePresence>
        {showBubble && (
          <motion.div
            key={`bubble-${tapCount}-${quote}`}
            role="status"
            aria-live="polite"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.86, y: 6 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 4 }}
            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            className="absolute right-[90%] bottom-6 z-30 w-44 sm:w-52 rounded-2xl px-3 py-2 text-[11px] font-semibold leading-snug pointer-events-none"
            style={{
              backgroundColor: theme.surfaceBg,
              color: theme.textPrimary,
              border: `1.5px solid ${theme.borderCard}`,
              boxShadow: theme.tonalShadow,
            }}
          >
            <span>{quote}</span>
            <span
              aria-hidden="true"
              className="absolute -right-1.5 bottom-3 w-3 h-3 rotate-45"
              style={{
                backgroundColor: theme.surfaceBg,
                borderRight: `1.5px solid ${theme.borderCard}`,
                borderTop: `1.5px solid ${theme.borderCard}`,
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive 3D Usagi Button (stationary tap hitbox, inner idle float) */}
      <motion.button
        ref={btnRef}
        type="button"
        onClick={handleTap}
        aria-label={`Sapa Usagi Berry Nurse (${theme.statusLabel})`}
        data-testid="usagi-mascot-button"
        whileTap={
          shouldReduceMotion
            ? undefined
            : { scaleX: 1.12, scaleY: 0.88 }
        }
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        className="relative cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4D79] rounded-full"
        style={{ width: size, height: size }}
      >
        <motion.div
          animate={
            shouldReduceMotion
              ? undefined
              : {
                  y: [0, -5, 0],
                }
          }
          transition={
            shouldReduceMotion
              ? undefined
              : {
                  y: { repeat: Infinity, duration: 3.4, ease: 'easeInOut' },
                }
          }
          className="relative w-full h-full"
        >
          {/* Soft Blush Overload Aura */}
          <AnimatePresence>
            {(showBlushBurst || isBlushOverload) && (
              <motion.span
                key={`glow-${tapCount}`}
                initial={{ opacity: 0, scale: 0.72 }}
                animate={{ opacity: isBlushOverload ? 0.95 : 0.75, scale: isBlushOverload ? 1.15 : 1.04 }}
                exit={{ opacity: 0, scale: 1.25 }}
                transition={{ duration: 0.45 }}
                className="absolute inset-1 rounded-full pointer-events-none"
                style={{
                  background: `radial-gradient(circle, ${theme.underBounceGlow} 0%, transparent 72%)`,
                }}
              />
            )}
          </AnimatePresence>

          {/* Mood-specific Sparkles & Petting Heart Rain on Tap */}
          <AnimatePresence>
            {showBlushBurst && !shouldReduceMotion && (
              <>
                {isBlushOverload ? (
                  HEART_RAIN_OFFSETS.map((h, i) => (
                    <motion.span
                      key={`heart-${tapCount}-${i}`}
                      initial={{ opacity: 0, scale: 0.4, x: 0, y: 12 }}
                      animate={{ opacity: [0, 1, 0], scale: [0.5, 1.1, 0.8], x: h.x, y: h.y }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.95, delay: h.delay, ease: 'easeOut' }}
                      className="absolute top-3 left-1/2 pointer-events-none"
                    >
                      <MiniFloatingHeart
                        color={i % 2 === 0 ? theme.accent : theme.ribbon}
                        size={h.size}
                      />
                    </motion.span>
                  ))
                ) : (
                  <>
                    <motion.img
                      key={`s1-${tapCount}`}
                      src={
                        theme.mood === 'lembur'
                          ? '/assets/kawaii/strawberry-glossy.webp'
                          : '/assets/kawaii/star-chubby.webp'
                      }
                      alt=""
                      aria-hidden="true"
                      initial={{ opacity: 0, scale: 0.3, x: 0, y: 12 }}
                      animate={{ opacity: [0, 1, 0], scale: [0.4, 1.05, 0.7], x: -18, y: -18 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.75, ease: 'easeOut' }}
                      className="w-6 h-6 object-contain absolute top-1 left-1 pointer-events-none"
                    />
                    <motion.img
                      key={`s2-${tapCount}`}
                      src="/assets/kawaii/star-chubby.webp"
                      alt=""
                      aria-hidden="true"
                      initial={{ opacity: 0, scale: 0.3, x: 0, y: 10 }}
                      animate={{ opacity: [0, 1, 0], scale: [0.4, 0.95, 0.6], x: 14, y: -22 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.8, ease: 'easeOut' }}
                      className="w-5 h-5 object-contain absolute top-2 right-1 pointer-events-none"
                    />
                  </>
                )}

                {theme.mood === 'sleepy' && (
                  <motion.span
                    key={`sleep-bubble-${tapCount}`}
                    initial={{ opacity: 0, scale: 0.5, y: 0 }}
                    animate={{ opacity: [0, 0.85, 0], scale: [0.6, 1.35, 1.5], y: -24 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.9, ease: 'easeOut' }}
                    className="w-5 h-5 rounded-full bg-white/80 border border-[#FFA8C5] absolute top-2 left-4 pointer-events-none"
                  />
                )}
              </>
            )}
          </AnimatePresence>

          <motion.img
            key={theme.usagiAsset}
            src={theme.usagiAsset}
            alt={`Usagi Berry Nurse - ${theme.statusLabel}`}
            width={size}
            height={size}
            initial={shouldReduceMotion ? false : { opacity: 0.6, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="w-full h-full object-contain drop-shadow-[0_10px_18px_rgba(78,35,50,0.14)] pointer-events-none"
            draggable={false}
          />
        </motion.div>
      </motion.button>
    </div>
  );
};
