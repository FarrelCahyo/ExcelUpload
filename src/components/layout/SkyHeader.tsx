import React, { useRef, useState } from 'react';
import { Upload, Crown, RefreshCw } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ShiftThemeToken } from '../../theme/shiftThemes';
import { UsagiNurseMascot } from '../kawaii/UsagiNurseMascot';

interface SkyHeaderProps {
  theme: ShiftThemeToken;
  periodBadge: string;
  activeNurse: string;
  primaryNurse?: string;
  onReturnToAfiz: () => void;
  onQuickUpload: (files: FileList) => Promise<void>;
  isLoading?: boolean;
  loveStreak?: number;
  onIncrementStreak?: () => void;
}

export const SkyHeader: React.FC<SkyHeaderProps> = ({
  theme,
  periodBadge,
  activeNurse,
  primaryNurse = 'Afiz',
  onReturnToAfiz,
  onQuickUpload,
  isLoading = false,
  loveStreak,
  onIncrementStreak,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const isAfiz = activeNurse.toLowerCase() === primaryNurse.toLowerCase();

  const [cloudBounces, setCloudBounces] = useState<[number, number, number]>([0, 0, 0]);
  const [starSpins, setStarSpins] = useState<[number, number, number]>([0, 0, 0]);

  const bounceCloud = (idx: 0 | 1 | 2) => {
    setCloudBounces((prev) => {
      const next: [number, number, number] = [...prev] as [number, number, number];
      next[idx] += 1;
      return next;
    });
  };

  const spinStar = (idx: 0 | 1 | 2) => {
    setStarSpins((prev) => {
      const next: [number, number, number] = [...prev] as [number, number, number];
      next[idx] += 1;
      return next;
    });
  };

  return (
    <header
      className="relative overflow-x-clip overflow-y-visible transition-colors duration-500"
      style={{
        background: `linear-gradient(180deg, ${theme.skyFrom} 0%, ${theme.skyTo} 100%)`,
      }}
    >
      {/* Interactive Clouds, Stars & Sparkle Dots */}
      <div className="absolute inset-0 overflow-hidden z-10 pointer-events-none">
        {/* Top-Left Cloud */}
        <button
          type="button"
          onClick={() => bounceCloud(0)}
          aria-label="Sentuh awan kiri"
          data-testid="sky-cloud-left"
          className="pointer-events-auto absolute top-[18px] left-2.5 w-[90px] cursor-pointer focus:outline-none"
        >
          <motion.div
            key={`cl0-${cloudBounces[0]}`}
            initial={false}
            animate={
              !shouldReduceMotion && cloudBounces[0] > 0
                ? { scale: [1, 1.18, 0.93, 1.04, 1] }
                : { scale: 1 }
            }
            transition={{ type: 'spring', stiffness: 320, damping: 16 }}
            className="animate-cloud-slow w-full"
          >
            <img
              src="/assets/kawaii/cloud-soft.webp"
              alt=""
              className="w-full h-auto object-contain pointer-events-none drop-shadow-[0_6px_10px_rgba(244,114,182,0.16)]"
            />
          </motion.div>
        </button>

        {/* Top-Right Cloud */}
        <button
          type="button"
          onClick={() => bounceCloud(1)}
          aria-label="Sentuh awan kanan"
          data-testid="sky-cloud-right"
          className="pointer-events-auto absolute top-4 right-1 w-[104px] cursor-pointer focus:outline-none"
        >
          <motion.div
            key={`cl1-${cloudBounces[1]}`}
            initial={false}
            animate={
              !shouldReduceMotion && cloudBounces[1] > 0
                ? { scale: [1, 1.16, 0.94, 1.03, 1] }
                : { scale: 1 }
            }
            transition={{ type: 'spring', stiffness: 320, damping: 16 }}
            className="animate-cloud-reverse w-full"
          >
            <img
              src="/assets/kawaii/cloud-soft.webp"
              alt=""
              className="w-full h-auto opacity-95 object-contain pointer-events-none drop-shadow-[0_6px_10px_rgba(244,114,182,0.16)]"
            />
          </motion.div>
        </button>

        {/* Bottom-Left Marshmallow Cloud */}
        <button
          type="button"
          onClick={() => bounceCloud(2)}
          aria-label="Sentuh awan bawah"
          data-testid="sky-cloud-bottom"
          className="pointer-events-auto absolute bottom-2 -left-5 w-[124px] cursor-pointer focus:outline-none"
        >
          <motion.div
            key={`cl2-${cloudBounces[2]}`}
            initial={false}
            animate={
              !shouldReduceMotion && cloudBounces[2] > 0
                ? { scale: [1, 1.15, 0.94, 1.04, 1] }
                : { scale: 1 }
            }
            transition={{ type: 'spring', stiffness: 320, damping: 16 }}
            className="animate-cloud-slow w-full"
            style={{ animationDuration: '26s' }}
          >
            <img
              src="/assets/kawaii/cloud-soft.webp"
              alt=""
              className="w-full h-auto opacity-92 object-contain pointer-events-none drop-shadow-[0_6px_10px_rgba(244,114,182,0.16)]"
            />
          </motion.div>
        </button>

        {/* 3 Interactive Chubby Stars (360° Spin + Pop) */}
        <button
          type="button"
          onClick={() => spinStar(0)}
          aria-label="Sentuh bintang langit 1"
          data-testid="sky-star-0"
          className="pointer-events-auto absolute top-5 left-[123px] w-8 h-8 flex items-center justify-center cursor-pointer focus:outline-none"
        >
          <motion.div
            animate={
              !shouldReduceMotion
                ? { rotate: starSpins[0] * 360, scale: starSpins[0] > 0 ? [1, 1.35, 1] : 1 }
                : undefined
            }
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="animate-star-twinkle w-[22px] h-[22px]"
          >
            <img
              src="/assets/kawaii/star-chubby.webp"
              alt=""
              className="w-full h-full object-contain pointer-events-none"
            />
          </motion.div>
        </button>

        <button
          type="button"
          onClick={() => spinStar(1)}
          aria-label="Sentuh bintang langit 2"
          data-testid="sky-star-1"
          className="pointer-events-auto absolute top-[109px] left-[131px] w-8 h-8 flex items-center justify-center cursor-pointer focus:outline-none"
        >
          <motion.div
            animate={
              !shouldReduceMotion
                ? { rotate: starSpins[1] * 360, scale: starSpins[1] > 0 ? [1, 1.35, 1] : 1 }
                : undefined
            }
            transition={{ duration: 0.5, ease: 'easeOut' }}
            style={{ animationDelay: '1.1s' }}
            className="animate-star-twinkle w-[18px] h-[18px]"
          >
            <img
              src="/assets/kawaii/star-chubby.webp"
              alt=""
              className="w-full h-full object-contain pointer-events-none"
            />
          </motion.div>
        </button>

        <button
          type="button"
          onClick={() => spinStar(2)}
          aria-label="Sentuh bintang langit 3"
          data-testid="sky-star-2"
          className="pointer-events-auto absolute top-[68px] right-2 w-8 h-8 flex items-center justify-center cursor-pointer focus:outline-none"
        >
          <motion.div
            animate={
              !shouldReduceMotion
                ? { rotate: starSpins[2] * 360, scale: starSpins[2] > 0 ? [1, 1.35, 1] : 1 }
                : undefined
            }
            transition={{ duration: 0.5, ease: 'easeOut' }}
            style={{ animationDelay: '1.8s' }}
            className="animate-star-twinkle w-5 h-5"
          >
            <img
              src="/assets/kawaii/star-chubby.webp"
              alt=""
              className="w-full h-full object-contain pointer-events-none"
            />
          </motion.div>
        </button>

        {/* Glowing White Sky Sparkle Dots */}
        <span
          aria-hidden="true"
          className="animate-star-twinkle absolute top-[54px] left-6 w-2 h-2 rounded-full bg-white shadow-[0_0_8px_#FFFFFF]"
        />
        <span
          aria-hidden="true"
          className="animate-star-twinkle absolute top-[34px] right-[122px] w-2 h-2 rounded-full bg-white shadow-[0_0_8px_#FFFFFF]"
          style={{ animationDelay: '0.8s' }}
        />
      </div>

      {/* Main Sky Header Content (z-30 sits cleanly above bottom cloud-wave z-10) */}
      <div
        data-testid="sky-header-content"
        className="relative z-30 max-w-xl mx-auto px-4 h-auto pt-6 pb-10 pointer-events-none"
      >
        <div className="flex items-start justify-between gap-2 pointer-events-none">
          {/* Left Column: Puffy 3D Sticker Logo + Hearts + Period & Quick File Pills */}
          <div className="mt-3 pl-1 flex-1 min-w-0 pointer-events-auto">
            <div className="inline-flex items-start gap-1">
              <h1
                className="sheyla-puffy-logo text-[38px] sm:text-[42px] transition-colors duration-300"
                style={{ color: theme.accent }}
              >
                Sheyla
              </h1>
              <div
                aria-hidden="true"
                className="flex items-start gap-0.5 mt-0.5 pointer-events-none"
              >
                <img
                  src="/assets/kawaii/heart-glossy.webp"
                  alt=""
                  className="w-[18px] h-[18px] object-contain"
                />
                <img
                  src="/assets/kawaii/heart-glossy.webp"
                  alt=""
                  className="w-3 h-3 mt-1.5 object-contain"
                />
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {periodBadge && (
                <span
                  data-testid="header-period-badge"
                  title={periodBadge}
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold backdrop-blur-sm max-w-[210px]"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.84)',
                    color: theme.textPrimary,
                    border: '1px solid rgba(255, 255, 255, 0.92)',
                    boxShadow: `inset 0 1px 2px #FFFFFF, 0 4px 10px ${theme.cardGlow}`,
                  }}
                >
                  <img
                    src="/assets/kawaii/strawberry-glossy.webp"
                    alt=""
                    aria-hidden="true"
                    className="w-3.5 h-3.5 object-contain shrink-0"
                  />
                  <span className="truncate">{periodBadge}</span>
                </span>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.xlsm,.ods,.csv"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    onQuickUpload(e.target.files);
                    e.target.value = '';
                  }
                }}
              />

              <button
                type="button"
                disabled={isLoading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-display font-bold text-[10.5px] whitespace-nowrap transition-transform active:scale-95 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.88)',
                  color: theme.textPrimary,
                  border: '1px solid rgba(255, 255, 255, 0.95)',
                  boxShadow: `inset 0 1px 2px #FFFFFF, 0 4px 10px ${theme.cardGlow}`,
                }}
                title="Ganti jadwal dengan file spreadsheet baru (.xlsx, .xls, .xlsm, .ods, .csv)"
              >
                {isLoading ? (
                  <RefreshCw className="w-3 h-3 shrink-0 animate-spin" style={{ color: theme.accent }} />
                ) : (
                  <Upload className="w-3 h-3 shrink-0" style={{ color: theme.accent }} />
                )}
                <span>{isLoading ? 'Memproses...' : 'Ganti File'}</span>
              </button>

              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-display font-extrabold whitespace-nowrap"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.86)',
                  color: theme.textPrimary,
                  border: '1px solid rgba(255, 255, 255, 0.94)',
                  boxShadow: `inset 0 1px 2px #FFFFFF, 0 4px 10px ${theme.cardGlow}`,
                }}
              >
                <img
                  src={theme.shiftIconAsset}
                  alt=""
                  aria-hidden="true"
                  className="w-4 h-4 object-contain shrink-0"
                />
                <span>{theme.statusLabel}</span>
              </span>

              {!isAfiz && (
                <button
                  type="button"
                  onClick={onReturnToAfiz}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-display font-bold text-[10.5px] text-white whitespace-nowrap transition-transform active:scale-95 cursor-pointer"
                  style={{
                    background: theme.buttonGradient,
                    boxShadow: theme.buttonShadow,
                  }}
                >
                  <Crown className="w-3 h-3 shrink-0" />
                  <span>{primaryNurse}</span>
                </button>
              )}
            </div>

            {!isAfiz && (
              <p
                className="mt-1.5 text-[11px] font-bold whitespace-nowrap"
                style={{ color: theme.textMuted }}
              >
                Intip Jadwal {activeNurse}
              </p>
            )}
          </div>

          {/* Right Column: Large Usagi Berry Nurse */}
          <div className="shrink-0 mt-1 mr-0.5 pointer-events-auto">
            <UsagiNurseMascot
              theme={theme}
              nurseName={activeNurse}
              size={134}
              externalStreak={loveStreak}
              onIncrementStreak={onIncrementStreak}
            />
          </div>
        </div>
      </div>

      {/* Soft Puffy Scalloped Cloud Edge Wave */}
      <svg
        aria-hidden="true"
        viewBox="0 0 390 34"
        preserveAspectRatio="none"
        className="pointer-events-none absolute left-0 right-0 bottom-0 w-full h-[24px] z-10"
        style={{ filter: 'drop-shadow(0 -3px 6px rgba(244, 114, 182, 0.14))' }}
      >
        <path
          fill={theme.canvasBg}
          className="transition-colors duration-500"
          d="M0,22 C24,4 58,4 82,19 C104,6 138,6 160,20 C186,4 224,4 248,19 C272,6 306,6 330,20 C354,6 376,8 390,18 L390,34 L0,34 Z"
        />
      </svg>
    </header>
  );
};
