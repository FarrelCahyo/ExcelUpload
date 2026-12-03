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
}

export const UsagiNurseMascot: React.FC<UsagiNurseMascotProps> = ({
  theme,
  nurseName = 'Afiz',
  size = 128,
  className = '',
  initialShowBubble = false,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [tapCount, setTapCount] = useState(0);
  const [showBubble, setShowBubble] = useState(initialShowBubble);
  const [showBlushBurst, setShowBlushBurst] = useState(false);
  const [quote, setQuote] = useState(() => pickRandomUsagiQuote(theme.mood));
  const hideTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setQuote(pickRandomUsagiQuote(theme.mood));
  }, [theme.mood]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    };
  }, []);

  const handleTap = () => {
    setTapCount((c) => c + 1);
    const nextQuote = pickRandomUsagiQuote(theme.mood, quote);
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
          particleCount: 14,
          spread: 55,
          startVelocity: 18,
          scalar: 0.72,
          ticks: 45,
          origin: { x: originX, y: originY },
          colors: ['#FF4D79', '#FBBF24', '#A855F7', '#34D399', '#FFE4EE'],
          disableForReducedMotion: true,
        });
      } catch {
        // Ignore confetti errors in headless/test DOM environments
      }
    }

    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);

    hideTimerRef.current = window.setTimeout(() => setShowBubble(false), 4000);
    burstTimerRef.current = window.setTimeout(() => setShowBlushBurst(false), 900);
  };

  return (
    <div className={`relative inline-flex items-end select-none ${className}`}>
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
            className="absolute right-[86%] bottom-6 z-30 w-44 sm:w-52 rounded-2xl px-3 py-2 text-[11px] font-semibold leading-snug pointer-events-none"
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
        {/* Soft glowing blush halo behind mascot on tap */}
        <AnimatePresence>
          {showBlushBurst && (
            <motion.span
              key={`glow-${tapCount}`}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 0.85, scale: 1.08 }}
              exit={{ opacity: 0, scale: 1.25 }}
              transition={{ duration: 0.45 }}
              className="absolute inset-2 rounded-full pointer-events-none"
              style={{
                background: `radial-gradient(circle, ${theme.underBounceGlow} 0%, transparent 72%)`,
              }}
            />
          )}
        </AnimatePresence>

        {/* Star Sparkle Burst on Tap */}
        <AnimatePresence>
          {showBlushBurst && !shouldReduceMotion && (
            <>
              <motion.img
                key={`s1-${tapCount}`}
                src="/assets/kawaii/star-chubby.webp"
                alt=""
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0.3, x: 0, y: 12 }}
                animate={{ opacity: [0, 1, 0], scale: [0.4, 1, 0.7], x: -16, y: -18 }}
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
                animate={{ opacity: [0, 1, 0], scale: [0.4, 0.9, 0.6], x: 14, y: -22 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className="w-5 h-5 object-contain absolute top-2 right-1 pointer-events-none"
              />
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
          className="w-full h-full object-contain drop-shadow-[0_10px_18px_rgba(74,21,37,0.12)] pointer-events-none"
          draggable={false}
        />
        </motion.div>
      </motion.button>
    </div>
  );
};
