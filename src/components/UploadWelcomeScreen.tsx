import React, { useRef, useState } from 'react';
import { Upload, AlertCircle, Sparkles, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { SHIFT_THEMES } from '../theme/shiftThemes';

interface UploadWelcomeScreenProps {
  onUploadFile: (files: FileList | File[]) => Promise<void>;
  isLoading: boolean;
  error: string | null;
  onDismissError?: () => void;
}

export const UploadWelcomeScreen: React.FC<UploadWelcomeScreenProps> = ({
  onUploadFile,
  isLoading,
  error,
  onDismissError,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const theme = SHIFT_THEMES.strawberry;

  const openPicker = () => {
    if (!isLoading) {
      inputRef.current?.click();
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isLoading) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await onUploadFile(e.dataTransfer.files);
    }
  };

  return (
    <div
      className="min-h-[100dvh] block px-4 py-8"
      style={{
        background: `linear-gradient(180deg, ${theme.skyFrom} 0%, ${theme.canvasBg} 52%)`,
      }}
    >
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-sm mx-auto"
      >
        <div
          className="rounded-[28px] p-5 relative"
          style={{
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FFFDFD 100%)',
            border: '1.5px solid rgba(255, 255, 255, 0.95)',
            boxShadow: theme.tonalShadow,
          }}
        >
          <img
            src="/assets/kawaii/ribbon-bow.webp"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -top-5 -right-2.5 w-16 h-16 rotate-12 object-contain z-20 drop-shadow-[0_6px_10px_rgba(236,72,153,0.22)]"
          />

          {/* Kawaii Sky Hero Banner */}
          <div
            className="rounded-[20px] p-4 text-center relative overflow-hidden"
            style={{
              background: `linear-gradient(180deg, ${theme.skyFrom} 0%, ${theme.skyTo} 100%)`,
              border: '1.5px solid rgba(255, 255, 255, 0.9)',
            }}
          >
            <img
              src="/assets/kawaii/cloud-soft.webp"
              alt=""
              aria-hidden="true"
              className="animate-cloud-slow absolute -left-6 bottom-0 w-28 opacity-85 object-contain pointer-events-none"
            />
            <img
              src="/assets/kawaii/star-chubby.webp"
              alt=""
              aria-hidden="true"
              className="animate-star-twinkle absolute right-4 top-3 w-5 h-5 object-contain pointer-events-none"
            />

            <div className="relative z-10 flex flex-col items-center">
              <img
                src="/assets/kawaii/usagi-sunny.webp"
                alt="Usagi Berry Nurse"
                className="w-28 h-28 object-contain drop-shadow-[0_10px_14px_rgba(74,21,37,0.14)]"
              />
              <div className="relative inline-block mt-1">
                <h1
                  className="sheyla-puffy-logo text-[34px]"
                  style={{ color: theme.accent }}
                >
                  Sheyla
                </h1>
                <img
                  src="/assets/kawaii/heart-glossy.webp"
                  alt=""
                  aria-hidden="true"
                  className="w-4 h-4 object-contain absolute -top-2 -right-4 pointer-events-none"
                />
              </div>
              <p
                className="mt-1.5 text-xs font-bold"
                style={{ color: theme.textMuted }}
              >
                Asisten Jadwal Dinas Klinik Afiz
              </p>
            </div>
          </div>

          {/* 3 Benefit Pills */}
          <div className="grid grid-cols-3 gap-2 my-4 text-center">
            <div className="rounded-[14px] p-2 bg-[#FEF3C7] border border-[#FDE68A]">
              <div className="font-display font-bold text-[11px] text-[#D97706]">4 Tema Shift</div>
              <div className="text-[10px] text-[#4A2511] font-medium">Pagi · Sore · Lembur</div>
            </div>
            <div className="rounded-[14px] p-2 bg-[#FFE4EE] border border-[#FBCFE8]">
              <div className="font-display font-bold text-[11px] text-[#E11D48]">1 File Aktif</div>
              <div className="text-[10px] text-[#4A1525] font-medium">Mode Ganti Bersih</div>
            </div>
            <div className="rounded-[14px] p-2 bg-[#DCFCE7] border border-[#A7F3D0]">
              <div className="font-display font-bold text-[11px] text-[#15803D]">Info Cepat</div>
              <div className="text-[10px] text-[#143D2B] font-medium">Siap Baca &amp; WA</div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-3 rounded-[16px] bg-[#FFE4E6] border border-[#FDA4AF] p-3 flex items-start justify-between gap-2 text-[#9F1239] text-xs font-medium"
            >
              <div className="flex items-start gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#E11D48]" />
                <div className="break-words">{error}</div>
              </div>
              {onDismissError && (
                <button
                  type="button"
                  onClick={onDismissError}
                  aria-label="Tutup pesan error"
                  className="p-0.5 rounded-full hover:bg-[#FECDD3] shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {/* Single-File Dropzone */}
          <div
            role="button"
            tabIndex={isLoading ? -1 : 0}
            aria-disabled={isLoading}
            aria-label="Pilih atau seret file jadwal spreadsheet"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openPicker();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (!isLoading) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={openPicker}
            className="cursor-pointer rounded-[18px] border-2 border-dashed p-5 text-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4D79] aria-disabled:opacity-70 aria-disabled:cursor-not-allowed"
            style={{
              borderColor: isDragging ? theme.accent : theme.highlight,
              backgroundColor: isDragging ? '#FFE4EE' : theme.canvasBg,
            }}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls,.xlsm,.ods,.csv"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  onUploadFile(e.target.files);
                  e.target.value = '';
                }
              }}
            />

            <div className="flex justify-center mb-2">
              <img
                src="/assets/kawaii/milk-bottle.webp"
                alt=""
                aria-hidden="true"
                className="w-12 h-12 object-contain animate-milk-float"
              />
            </div>

            <h2
              className="font-display text-sm font-bold"
              style={{ color: theme.textPrimary }}
            >
              {isLoading ? 'Meracik Jadwal Afiz...' : 'Upload 1 File Jadwal Spreadsheet'}
            </h2>
            <p className="text-[11px] mt-1 leading-snug" style={{ color: theme.textMuted }}>
              Mendukung .xlsx, .xls, .xlsm, .ods, dan .csv (maks 10 MB). Tersimpan aman di HP tanpa server.
            </p>

            <motion.span
              aria-hidden="true"
              whileTap={shouldReduceMotion || isLoading ? undefined : { scale: 0.96 }}
              className="mt-3.5 inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-white font-display font-bold text-xs"
              style={{
                background: theme.buttonGradient,
                boxShadow: theme.buttonShadow,
              }}
            >
              {isLoading ? <Sparkles className="w-3.5 h-3.5" /> : <Upload className="w-3.5 h-3.5" />}
              <span>{isLoading ? 'Memproses...' : 'Pilih File Jadwal'}</span>
            </motion.span>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
