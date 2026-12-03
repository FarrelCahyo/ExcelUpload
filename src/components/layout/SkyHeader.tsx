import React, { useRef } from 'react';
import { Upload, Crown } from 'lucide-react';
import { ShiftThemeToken } from '../../theme/shiftThemes';
import { UsagiNurseMascot } from '../kawaii/UsagiNurseMascot';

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
  const isAfiz = activeNurse.toLowerCase() === 'afiz';

  return (
    <header
      className="relative overflow-hidden transition-colors duration-500"
      style={{
        background: `linear-gradient(180deg, ${theme.skyFrom} 0%, ${theme.skyTo} 100%)`,
      }}
    >
      {/* Decorative GPU-only Clouds & Twinkling Stars */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src="/assets/kawaii/cloud-soft.webp"
          alt=""
          className="animate-cloud-slow absolute -left-8 bottom-3 w-36 sm:w-44 opacity-90 object-contain"
        />
        <img
          src="/assets/kawaii/cloud-soft.webp"
          alt=""
          className="animate-cloud-reverse absolute right-[-28px] top-6 w-28 sm:w-32 opacity-80 object-contain"
        />
        <img
          src="/assets/kawaii/star-chubby.webp"
          alt=""
          className="animate-star-twinkle absolute left-[46%] top-4 w-5 h-5 object-contain"
        />
        <img
          src="/assets/kawaii/star-chubby.webp"
          alt=""
          style={{ animationDelay: '1.1s' }}
          className="animate-star-twinkle absolute left-[18%] top-20 w-4 h-4 opacity-85 object-contain"
        />
        <img
          src="/assets/kawaii/star-chubby.webp"
          alt=""
          style={{ animationDelay: '2.0s' }}
          className="animate-star-twinkle absolute right-[36%] top-12 w-3.5 h-3.5 opacity-80 object-contain"
        />
      </div>

      {/* Main Header Content */}
      <div className="relative z-10 max-w-xl mx-auto px-4 pt-3.5 pb-6 flex flex-col">
        {/* Top Row: Brand + Quick Upload / Afiz Switch */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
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
                    backgroundColor: 'rgba(255, 255, 255, 0.86)',
                    color: theme.textPrimary,
                    border: `1px solid ${theme.borderCard}`,
                  }}
                >
                  <img
                    src="/assets/kawaii/strawberry-glossy.webp"
                    alt=""
                    aria-hidden="true"
                    className="w-3.5 h-3.5 object-contain shrink-0"
                  />
                  <span className="truncate">{periodBadge}</span>
                </button>
              </div>
            )}

            <p
              className="mt-1.5 text-[11px] font-semibold opacity-90"
              style={{ color: theme.textMuted }}
            >
              {isAfiz ? 'Jadwal Pribadi Afiz · Tap Usagi ✨' : `Intip Jadwal ${activeNurse} · Tap Usagi ✨`}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isAfiz && (
              <button
                type="button"
                onClick={onReturnToAfiz}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 font-display font-bold text-[11px] text-white transition-transform active:scale-95 cursor-pointer"
                style={{
                  backgroundColor: theme.accent,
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
                backgroundColor: 'rgba(255, 255, 255, 0.88)',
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

        {/* Mascot Row: Open sky on left for speech bubble, Interactive 3D Usagi peeking on right */}
        <div className="mt-1 flex items-end justify-end gap-2 min-h-[96px]">
          <UsagiNurseMascot
            theme={theme}
            nurseName={activeNurse}
            size={116}
            className="-mb-5 mr-1"
          />
        </div>
      </div>

      {/* Smooth SVG Milk Wave Divider */}
      <div
        aria-hidden="true"
        className="relative z-10 w-full overflow-hidden leading-none -mt-3"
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
      </div>
    </header>
  );
};
