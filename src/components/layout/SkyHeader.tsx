import React, { useRef, useState } from 'react';
import { Upload, Crown } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ShiftThemeToken } from '../../theme/shiftThemes';
import { UsagiNurseMascot } from '../kawaii/UsagiNurseMascot';
import { CoquetteRibbonBow, ScallopedLaceTrim } from '../kawaii/CoquetteOrnaments';

interface SkyHeaderProps {
  theme: ShiftThemeToken;
  periodBadge: string;
  activeNurse: string;
  onReturnToAfiz: () => void;
  onQuickUpload: (files: FileList) => Promise<void>;
}

export const SkyHeader: React.FC<SkyHeaderProps> = ({
  theme,
  periodBadge,
  activeNurse,
  onReturnToAfiz,
  onQuickUpload,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const isAfiz = activeNurse.toLowerCase() === 'afiz';

  const [cloudBounces, setCloudBounces] = useState<[number, number]>([0, 0]);
  const [starSpins, setStarSpins] = useState<[number, number, number]>([0, 0, 0]);

  const bounceCloud = (idx: 0 | 1) => {
    setCloudBounces((prev) => {
      const next: [number, number] = [...prev] as [number, number];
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
      className="relative overflow-hidden transition-colors duration-500"
      style={{
        background: `linear-gradient(180deg, ${theme.skyFrom} 0%, ${theme.skyTo} 100%)`,
      }}
    >
      {/* Interactive Clouds & Stars (NO pointer-events-none!) */}
      <div className="absolute inset-0 overflow-hidden z-10 pointer-events-none">
        {/* Left Cloud - Interactive Jelly Bounce (outer button stays stationary for reliable taps) */}
        <button
          type="button"
          onClick={() => bounceCloud(0)}
          aria-label="Sentuh awan kiri"
          data-testid="sky-cloud-left"
          className="pointer-events-auto absolute -left-5 bottom-4 w-28 sm:w-32 cursor-pointer focus:outline-none"
        >
          <motion.div
            key={`cl0-${cloudBounces[0]}`}
            initial={false}
            animate={
              !shouldReduceMotion && cloudBounces[0] > 0
                ? { scale: [1, 1.16, 0.93, 1.04, 1] }
                : { scale: 1 }
            }
            transition={{ type: 'spring', stiffness: 320, damping: 16 }}
            className="animate-cloud-slow w-full"
          >
            <img
              src="/assets/kawaii/cloud-soft.webp"
              alt=""
              className="w-full h-auto opacity-95 object-contain pointer-events-none"
            />
          </motion.div>
        </button>

        {/* Right Top Cloud - Interactive Jelly Bounce */}
        <button
          type="button"
          onClick={() => bounceCloud(1)}
          aria-label="Sentuh awan kanan"
          data-testid="sky-cloud-right"
          className="pointer-events-auto absolute right-[-20px] top-12 w-24 sm:w-28 cursor-pointer focus:outline-none"
        >
          <motion.div
            key={`cl1-${cloudBounces[1]}`}
            initial={false}
            animate={
              !shouldReduceMotion && cloudBounces[1] > 0
                ? { scale: [1, 1.15, 0.94, 1.03, 1] }
                : { scale: 1 }
            }
            transition={{ type: 'spring', stiffness: 320, damping: 16 }}
            className="animate-cloud-reverse w-full"
          >
            <img
              src="/assets/kawaii/cloud-soft.webp"
              alt=""
              className="w-full h-auto opacity-85 object-contain pointer-events-none"
            />
          </motion.div>
        </button>

        {/* Interactive Twinkle Stars (360° Spin + Scale Pop, stationary hit target) */}
        <button
          type="button"
          onClick={() => spinStar(0)}
          aria-label="Sentuh bintang langit 1"
          data-testid="sky-star-0"
          className="pointer-events-auto absolute left-[60%] top-2.5 w-6 h-6 cursor-pointer focus:outline-none"
        >
          <motion.div
            animate={
              !shouldReduceMotion
                ? { rotate: starSpins[0] * 360, scale: starSpins[0] > 0 ? [1, 1.35, 1] : 1 }
                : undefined
            }
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="animate-star-twinkle w-full h-full"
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
          className="pointer-events-auto absolute left-[18%] top-24 w-5 h-5 opacity-90 cursor-pointer focus:outline-none"
        >
          <motion.div
            animate={
              !shouldReduceMotion
                ? { rotate: starSpins[1] * 360, scale: starSpins[1] > 0 ? [1, 1.35, 1] : 1 }
                : undefined
            }
            transition={{ duration: 0.55, ease: 'easeOut' }}
            style={{ animationDelay: '1.1s' }}
            className="animate-star-twinkle w-full h-full"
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
          className="pointer-events-auto absolute left-[63%] top-16 w-5 h-5 opacity-85 cursor-pointer focus:outline-none"
        >
          <motion.div
            animate={
              !shouldReduceMotion
                ? { rotate: starSpins[2] * 360, scale: starSpins[2] > 0 ? [1, 1.35, 1] : 1 }
                : undefined
            }
            transition={{ duration: 0.55, ease: 'easeOut' }}
            style={{ animationDelay: '2.0s' }}
            className="animate-star-twinkle w-full h-full"
          >
            <img
              src="/assets/kawaii/star-chubby.webp"
              alt=""
              className="w-full h-full object-contain pointer-events-none"
            />
          </motion.div>
        </button>
      </div>

      {/* Main Header Content */}
      <div className="relative z-20 max-w-xl mx-auto px-4 pt-3.5 pb-6 flex flex-col pointer-events-none">
        {/* Top Row: Brand + Quick Upload / Afiz Switch (empty center lets sky stars receive clicks) */}
        <div className="flex items-start justify-between gap-2 pointer-events-none">
          <div className="min-w-0 pointer-events-auto">
            <div className="flex items-center gap-1.5">
              <CoquetteRibbonBow
                ribbonColor={theme.ribbon}
                accentColor={theme.accent}
                size={34}
              />
              <h1
                className="font-display font-bold text-xl sm:text-2xl tracking-tight leading-none"
                style={{ color: theme.textPrimary }}
              >
                Sheyla
              </h1>
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-display font-bold"
                style={{
                  backgroundColor: theme.surfaceBg,
                  color: theme.accent,
                  border: `1px solid ${theme.borderCard}`,
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: theme.highlight }}
                />
                <span>{theme.statusLabel}</span>
              </span>
            </div>

            {periodBadge && (
              <div className="mt-1.5 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Ketuk untuk mengganti file jadwal aktif"
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-transform active:scale-95 cursor-pointer max-w-[235px] sm:max-w-[280px]"
                  style={{
                    backgroundColor: 'rgba(255, 253, 252, 0.88)',
                    color: theme.textPrimary,
                    border: `1px solid ${theme.borderCard}`,
                  }}
                >
                  <img
                    src="/assets/kawaii/strawberry-glossy.webp"
                    alt=""
                    aria-hidden="true"
                    className="w-4 h-4 object-contain shrink-0"
                  />
                  <span className="truncate">{periodBadge}</span>
                </button>
              </div>
            )}

            <p
              className="mt-1.5 text-[11px] font-semibold opacity-90"
              style={{ color: theme.textMuted }}
            >
              {isAfiz
                ? 'Jadwal Pribadi Afiz · Elus Usagi ✨'
                : `Intip Jadwal ${activeNurse} · Elus Usagi ✨`}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 pointer-events-auto">
            {!isAfiz && (
              <button
                type="button"
                onClick={onReturnToAfiz}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 font-display font-bold text-[11px] text-white transition-transform active:scale-95 cursor-pointer"
                style={{
                  background: theme.buttonGradient,
                  boxShadow: theme.buttonShadow,
                }}
              >
                <Crown className="w-3 h-3" />
                <span>Afiz</span>
              </button>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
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
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-display font-bold text-[11px] transition-transform active:scale-95 cursor-pointer"
              style={{
                backgroundColor: 'rgba(255, 253, 252, 0.90)',
                color: theme.textPrimary,
                border: `1px solid ${theme.borderCard}`,
              }}
              title="Ganti jadwal dengan file Excel (.xlsx) baru"
            >
              <Upload className="w-3.5 h-3.5" style={{ color: theme.accent }} />
              <span>Ganti File</span>
            </button>
          </div>
        </div>

        {/* Mascot Row */}
        <div className="mt-1 flex items-end justify-end gap-2 min-h-[104px]">
          <div className="pointer-events-auto">
            <UsagiNurseMascot
              theme={theme}
              nurseName={activeNurse}
              size={theme.mood === 'sleepy' ? 124 : theme.mood === 'lembur' ? 120 : 116}
              className="-mb-5 mr-1"
            />
          </div>
        </div>
      </div>

      {/* Smooth SVG Milk Wave + Delicate Scalloped Lace Trim */}
      <div
        aria-hidden="true"
        className="relative z-10 w-full overflow-hidden leading-none -mt-3 pointer-events-none"
      >
        <svg
          viewBox="0 0 390 28"
          preserveAspectRatio="none"
          className="block w-full h-6 sm:h-7"
        >
          <path
            d="M0,12 C65,28 130,0 195,14 C260,28 325,2 390,14 L390,28 L0,28 Z"
            fill={theme.canvasBg}
            className="transition-colors duration-500"
          />
        </svg>
        <div style={{ backgroundColor: theme.canvasBg }}>
          <ScallopedLaceTrim fillColor={theme.surfaceBg} strokeColor={theme.borderCard} />
        </div>
      </div>
    </header>
  );
};
