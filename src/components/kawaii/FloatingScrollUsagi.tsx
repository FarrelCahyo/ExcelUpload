import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { BerryTab } from '../../hooks/useScheduleStore';
import { ShiftThemeToken } from '../../theme/shiftThemes';
import { pickFloatingTabQuote } from '../../data/usagiQuotes';

interface FloatingScrollUsagiProps {
  theme: ShiftThemeToken;
  activeTab: BerryTab;
  loveStreak: number;
  onIncrementStreak: () => void;
}

const MINI_HEART_BURST = [
  { x: -24, y: -34, size: 15, delay: 0 },
  { x: -8, y: -44, size: 17, delay: 0.06 },
  { x: 16, y: -38, size: 14, delay: 0.1 },
];

export const FloatingScrollUsagi: React.FC<FloatingScrollUsagiProps> = ({
  theme,
  activeTab,
  loveStreak,
  onIncrementStreak,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [isVisible, setIsVisible] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.scrollY >= 140 : false
  );
  const [isPeeking, setIsPeeking] = useState(false);
  const [showBubble, setShowBubble] = useState(false);
  const [tapBurstKey, setTapBurstKey] = useState(0);
  const [quote, setQuote] = useState(() => pickFloatingTabQuote(activeTab, theme.mood));

  const lastScrollYRef = useRef<number>(typeof window !== 'undefined' ? window.scrollY : 0);
  const settleTimerRef = useRef<number | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);

  const rawTilt = useMotionValue(0);
  const rawBobY = useMotionValue(0);
  const scrollRotate = useSpring(rawTilt, { stiffness: 220, damping: 18 });
  const scrollBobY = useSpring(rawBobY, { stiffness: 240, damping: 18 });

  useEffect(() => {
    setQuote(pickFloatingTabQuote(activeTab, theme.mood));
  }, [activeTab, theme.mood]);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setIsVisible(y >= 140);

      if (!shouldReduceMotion) {
        const delta = y - lastScrollYRef.current;
        rawTilt.set(Math.max(-9, Math.min(9, delta * 0.28)));
        rawBobY.set(Math.max(-6, Math.min(6, -delta * 0.2)));

        if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = window.setTimeout(() => {
          rawTilt.set(0);
          rawBobY.set(0);
        }, 140);
      }

      lastScrollYRef.current = y;
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    };
  }, [rawBobY, rawTilt, shouldReduceMotion]);

  const handleTapUsagi = () => {
    if (isPeeking) {
      setIsPeeking(false);
    }
    onIncrementStreak();
    setTapBurstKey((k) => k + 1);
    setQuote(pickFloatingTabQuote(activeTab, theme.mood, quote));
    setShowBubble(true);

    if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => setShowBubble(false), 4800);
  };

  const handleBackToTop = () => {
    if (!shouldReduceMotion) {
      rawBobY.set(-10);
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = window.setTimeout(() => {
        rawBobY.set(0);
      }, 150);
    }
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({
        top: 0,
        behavior: shouldReduceMotion ? 'auto' : 'smooth',
      });
    }
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.aside
          key="floating-scroll-usagi"
          data-testid="floating-scroll-usagi"
          aria-label="Asisten Usagi Mengambang"
          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.72, y: 24 }}
          animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.78, y: 20 }}
          transition={
            shouldReduceMotion
              ? { duration: 0.14 }
              : { type: 'spring', stiffness: 320, damping: 24 }
          }
          className="fixed right-3 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+76px)] z-40 pointer-events-none select-none"
        >
          <motion.div
            animate={{ x: isPeeking ? 52 : 0 }}
            transition={
              shouldReduceMotion
                ? { duration: 0.12 }
                : { type: 'spring', stiffness: 340, damping: 26 }
            }
            className="relative flex flex-col items-center pointer-events-none"
          >
            {/* Contextual Mini Speech Bubble on Left Side */}
            <AnimatePresence mode="wait">
              {showBubble && !isPeeking && (
                <motion.div
                  key="floating-usagi-bubble"
                  data-testid="floating-usagi-bubble"
                  role="status"
                  aria-live="polite"
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.88, x: 10 }}
                  animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, x: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9, x: 8 }}
                  transition={{ type: 'spring', stiffness: 340, damping: 24 }}
                  className="pointer-events-none absolute right-full mr-2 bottom-4 w-max max-w-[205px] rounded-[18px] px-3 py-2 text-left"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.97)',
                    color: theme.textPrimary,
                    border: '1.5px solid #FFFFFF',
                    boxShadow: `inset 0 2px 4px rgba(255,255,255,0.95), 0 8px 20px ${theme.cardGlow}`,
                  }}
                >
                  {loveStreak > 0 && (
                    <div
                      data-testid="floating-usagi-streak"
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 mb-1 text-[10px] font-display font-extrabold whitespace-nowrap"
                      style={{
                        backgroundColor: theme.pillSoftBg,
                        color: theme.accent,
                      }}
                    >
                      <img
                        src="/assets/kawaii/heart-glossy.webp"
                        alt=""
                        aria-hidden="true"
                        className="w-3 h-3 object-contain shrink-0"
                      />
                      <span className="tabular-nums">Disayang ×{loveStreak}</span>
                    </div>
                  )}
                  <p className="text-[11px] font-bold leading-snug">{quote}</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Back-to-Top Mini Circle Button */}
            {!isPeeking && (
              <motion.button
                type="button"
                data-testid="floating-usagi-back-to-top"
                aria-label="Kembali ke paling atas"
                whileTap={shouldReduceMotion ? undefined : { scale: 0.88 }}
                onClick={handleBackToTop}
                className="pointer-events-auto mb-1 w-8 h-8 rounded-full inline-flex items-center justify-center cursor-pointer"
                style={{
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FFEAF2 100%)',
                  color: theme.accent,
                  border: '1.5px solid #FFFFFF',
                  boxShadow: `inset 0 1px 2px #FFFFFF, 0 4px 10px ${theme.cardGlow}`,
                }}
              >
                <ArrowUp className="w-3.5 h-3.5 stroke-[2.5]" />
              </motion.button>
            )}

            {/* Cloud Companion Container + Peek Handle */}
            <div className="relative flex items-center pointer-events-none">
              <button
                type="button"
                data-testid="floating-usagi-peek-toggle"
                aria-label={isPeeking ? 'Tampilkan Usagi penuh' : 'Selipkan Usagi ke samping'}
                onClick={() => {
                  setIsPeeking((prev) => {
                    const next = !prev;
                    if (next) setShowBubble(false);
                    return next;
                  });
                }}
                className="pointer-events-auto mr-0.5 w-7 h-9 rounded-full inline-flex items-center justify-center cursor-pointer"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.9)',
                  color: theme.textMuted,
                  border: '1px solid #FFFFFF',
                  boxShadow: `0 3px 8px ${theme.cardGlow}`,
                }}
              >
                {isPeeking ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>

              <motion.div
                style={
                  shouldReduceMotion
                    ? undefined
                    : {
                        rotate: scrollRotate,
                        y: scrollBobY,
                      }
                }
                className="pointer-events-none"
              >
                <motion.button
                  type="button"
                  data-testid="floating-usagi-button"
                  aria-label="Sapa Usagi mengambang"
                  whileTap={shouldReduceMotion ? undefined : { scaleX: 1.14, scaleY: 0.86 }}
                  transition={{ type: 'spring', stiffness: 340, damping: 18 }}
                  onClick={handleTapUsagi}
                  className="pointer-events-auto relative w-[72px] h-[72px] flex flex-col items-center justify-end cursor-pointer focus:outline-none"
                >
                  {/* Mini Glossy Heart Burst on Tap */}
                  <AnimatePresence>
                    {tapBurstKey > 0 && !shouldReduceMotion && (
                      <div
                        key={`mini-burst-${tapBurstKey}`}
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none overflow-visible z-20"
                      >
                        {MINI_HEART_BURST.map((p, idx) => (
                          <motion.img
                            key={idx}
                            src="/assets/kawaii/heart-glossy.webp"
                            alt=""
                            initial={{ opacity: 0, scale: 0.5, x: 0, y: 0 }}
                            animate={{
                              opacity: [0, 1, 0],
                              scale: [0.6, 1.12, 0.85],
                              x: p.x,
                              y: p.y,
                            }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.85, delay: p.delay, ease: 'easeOut' }}
                            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 object-contain"
                            style={{ width: p.size, height: p.size }}
                          />
                        ))}
                      </div>
                    )}
                  </AnimatePresence>

                  {/* Soft Cloud Cushion */}
                  <img
                    src="/assets/kawaii/cloud-soft.webp"
                    alt=""
                    aria-hidden="true"
                    width={68}
                    height={34}
                    className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[68px] h-auto object-contain pointer-events-none z-0"
                    style={{
                      filter: `drop-shadow(0 6px 12px ${theme.cardGlow})`,
                    }}
                  />

                  {/* Idle Bobbing Usagi Perched on Cloud */}
                  <motion.img
                    src={theme.usagiAsset}
                    alt={`Usagi mengambang (${theme.statusLabel})`}
                    width={56}
                    height={56}
                    animate={shouldReduceMotion ? undefined : { y: [0, -4, 0] }}
                    transition={
                      shouldReduceMotion
                        ? undefined
                        : { y: { repeat: Infinity, duration: 3.1, ease: 'easeInOut' } }
                    }
                    className="relative z-10 w-[56px] h-[56px] mb-2.5 object-contain pointer-events-none"
                    style={{
                      filter: 'drop-shadow(0 6px 10px rgba(74, 21, 37, 0.16))',
                    }}
                  />
                </motion.button>
              </motion.div>
            </div>
          </motion.div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
