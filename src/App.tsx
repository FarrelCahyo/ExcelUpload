import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, FileSpreadsheet, Info, RefreshCw, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useScheduleStore } from './hooks/useScheduleStore';
import { getNurseDayView } from './utils/excelParser';
import { getShiftTheme } from './theme/shiftThemes';
import { SkyHeader } from './components/layout/SkyHeader';
import { FloatingDock } from './components/layout/FloatingDock';
import { FloatingScrollUsagi } from './components/kawaii/FloatingScrollUsagi';
import { UploadWelcomeScreen } from './components/UploadWelcomeScreen';
import { TabHariIniAfiz } from './components/tabs/TabHariIniAfiz';
import { TabCekDokter } from './components/tabs/TabCekDokter';
import { TabIntipPerawat } from './components/tabs/TabIntipPerawat';
import { TabUploadPic } from './components/tabs/TabUploadPic';

export const App: React.FC = () => {
  const {
    book,
    periodBadge,
    selectedDate,
    setSelectedDate,
    selectedNurse,
    setSelectedNurse,
    activeTab,
    setActiveTab,
    swaps,
    addSwap,
    removeSwap,
    clearSwaps,
    uploadFile,
    clearSchedule,
    isLoading,
    error,
    setError,
    notice,
    dismissNotice,
    pendingSheetChoice,
    confirmSheetChoice,
    cancelSheetChoice,
  } = useScheduleStore();

  const shouldReduceMotion = useReducedMotion();
  const [loveStreak, setLoveStreak] = useState(0);
  const loveStreakTimerRef = useRef<number | null>(null);

  const handleIncrementLoveStreak = useCallback(() => {
    setLoveStreak((prev) => prev + 1);
    if (loveStreakTimerRef.current) window.clearTimeout(loveStreakTimerRef.current);
    loveStreakTimerRef.current = window.setTimeout(() => setLoveStreak(0), 10000);
  }, []);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    if (typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
    return () => {
      if (loveStreakTimerRef.current) window.clearTimeout(loveStreakTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!notice || (notice.type !== 'success' && notice.type !== 'info')) return;
    const timer = window.setTimeout(() => {
      dismissNotice();
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [notice, dismissNotice]);

  useEffect(() => {
    if (!pendingSheetChoice) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) {
        cancelSheetChoice();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingSheetChoice, isLoading, cancelSheetChoice]);

  const primaryNurse = useMemo(() => {
    if (!book || book.allNurses.length === 0) return 'Afiz';
    return book.allNurses.find((n) => n.toLowerCase() === 'afiz') || book.allNurses[0];
  }, [book]);

  const activeViewNurse = activeTab === 'INTIP_PERAWAT' ? selectedNurse || primaryNurse : primaryNurse;

  const activeSummary = useMemo(() => {
    if (!book || !selectedDate) return null;
    return getNurseDayView(book, selectedDate, activeViewNurse, swaps);
  }, [book, selectedDate, activeViewNurse, swaps]);

  const activeTheme = useMemo(
    () => getShiftTheme(activeSummary?.status ?? 'REGULER_PAGI'),
    [activeSummary]
  );

  const noticePalette = useMemo(() => {
    switch (notice?.type) {
      case 'success':
        return {
          bg: '#ECFDF5',
          border: '#A7F3D0',
          text: '#14532D',
          iconColor: '#16A34A',
          Icon: CheckCircle2,
        };
      case 'warning':
        return {
          bg: '#FFFBEB',
          border: '#FDE68A',
          text: '#78350F',
          iconColor: '#D97706',
          Icon: AlertTriangle,
        };
      case 'error':
        return {
          bg: '#FFE4E6',
          border: '#FDA4AF',
          text: '#9F1239',
          iconColor: '#E11D48',
          Icon: AlertCircle,
        };
      case 'info':
      default:
        return {
          bg: '#FFF5F9',
          border: '#FBCFE8',
          text: activeTheme.textPrimary,
          iconColor: activeTheme.accent,
          Icon: Info,
        };
    }
  }, [notice?.type, activeTheme.accent, activeTheme.textPrimary]);

  const noticeToast = (
    <AnimatePresence>
      {notice && (
        <motion.div
          key={notice.id}
          data-testid="app-notice-toast"
          role={notice.type === 'error' ? 'alert' : 'status'}
          aria-live={notice.type === 'error' ? 'assertive' : 'polite'}
          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
          animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
          transition={
            shouldReduceMotion
              ? { duration: 0.12 }
              : { type: 'spring', stiffness: 360, damping: 26 }
          }
          className="fixed bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+78px)] left-1/2 -translate-x-1/2 z-50 w-[calc(100%-24px)] max-w-md rounded-[20px] px-3.5 py-2.5 flex items-start justify-between gap-2.5"
          style={{
            backgroundColor: noticePalette.bg,
            border: `1.5px solid ${noticePalette.border}`,
            color: noticePalette.text,
            boxShadow: `inset 0 2px 4px rgba(255, 255, 255, 0.85), 0 10px 24px ${activeTheme.cardGlow}`,
          }}
        >
          <div className="flex items-start gap-2 min-w-0">
            <noticePalette.Icon
              className="w-4 h-4 shrink-0 mt-0.5"
              style={{ color: noticePalette.iconColor }}
            />
            <span className="text-xs font-bold leading-snug break-words">{notice.message}</span>
          </div>
          <button
            type="button"
            onClick={dismissNotice}
            aria-label="Tutup pemberitahuan"
            className="p-1 rounded-full shrink-0 hover:bg-white/70 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );

  const sheetPickerModal = (
    <AnimatePresence>
      {pendingSheetChoice && (
        <motion.div
          key="sheet-picker-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{
            backgroundColor: 'rgba(74, 21, 37, 0.34)',
            backdropFilter: 'blur(6px)',
          }}
          onClick={() => {
            if (!isLoading) cancelSheetChoice();
          }}
        >
          <motion.div
            key="sheet-picker-dialog"
            data-testid="sheet-picker-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sheet-picker-title"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 12 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 8 }}
            transition={
              shouldReduceMotion
                ? { duration: 0.12 }
                : { type: 'spring', stiffness: 360, damping: 26 }
            }
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[28px] p-5"
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FFF7FA 100%)',
              border: '2px solid rgba(255, 255, 255, 0.96)',
              boxShadow: activeTheme.tonalShadow,
            }}
          >
            <div className="flex items-start justify-between gap-2 mb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: activeTheme.pillSoftBg,
                    color: activeTheme.accent,
                    border: `1px solid ${activeTheme.pillSoftBorder}`,
                  }}
                >
                  <FileSpreadsheet className="w-4.5 h-4.5" />
                </span>
                <div className="min-w-0">
                  <h2
                    id="sheet-picker-title"
                    className="font-display font-extrabold text-base leading-tight"
                    style={{ color: activeTheme.textPrimary }}
                  >
                    Pilih Sheet Jadwal
                  </h2>
                  <p
                    className="text-[11px] font-semibold truncate mt-0.5"
                    style={{ color: activeTheme.textMuted }}
                  >
                    {pendingSheetChoice.fileName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isLoading}
                onClick={cancelSheetChoice}
                aria-label="Tutup pemilih sheet"
                className="p-1.5 rounded-full hover:bg-[#FFE4EE] disabled:opacity-40 cursor-pointer"
                style={{ color: activeTheme.textMuted }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs font-medium mb-3 leading-snug" style={{ color: activeTheme.textMuted }}>
              Ditemukan beberapa sheet di dalam file ini. Pilih satu sheet yang berisi jadwal shift:
            </p>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
              {pendingSheetChoice.sheets.map((sheetName) => (
                <motion.button
                  key={sheetName}
                  type="button"
                  disabled={isLoading}
                  data-testid={`sheet-option-${sheetName}`}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                  onClick={() => {
                    void confirmSheetChoice(sheetName);
                  }}
                  className="w-full rounded-[16px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left font-display font-bold text-sm cursor-pointer disabled:opacity-55"
                  style={{
                    backgroundColor: activeTheme.canvasBg,
                    color: activeTheme.textPrimary,
                    border: `1.5px solid ${activeTheme.borderCard}`,
                    boxShadow: `inset 0 2px 3px rgba(255,255,255,0.9), 0 4px 10px ${activeTheme.cardGlow}`,
                  }}
                >
                  <span className="truncate">{sheetName}</span>
                  {isLoading ? (
                    <RefreshCw className="w-4 h-4 shrink-0 animate-spin" style={{ color: activeTheme.accent }} />
                  ) : (
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-extrabold shrink-0"
                      style={{ backgroundColor: activeTheme.pillSoftBg, color: activeTheme.accent }}
                    >
                      Pilih
                    </span>
                  )}
                </motion.button>
              ))}
            </div>

            <button
              type="button"
              disabled={isLoading}
              onClick={cancelSheetChoice}
              data-testid="sheet-picker-cancel"
              className="mt-4 w-full rounded-full py-2 px-4 font-display font-bold text-xs cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: activeTheme.pillSoftBg,
                color: activeTheme.textPrimary,
                border: `1px solid ${activeTheme.pillSoftBorder}`,
              }}
            >
              Batal
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (!book) {
    return (
      <>
        {noticeToast}
        {sheetPickerModal}
        <UploadWelcomeScreen
          onUploadFile={uploadFile}
          isLoading={isLoading}
          error={error}
          onDismissError={() => setError(null)}
        />
      </>
    );
  }

  return (
    <div
      className="min-h-[100dvh] block pb-28 transition-colors duration-500"
      style={{ backgroundColor: activeTheme.canvasBg, color: activeTheme.textPrimary }}
    >
      {noticeToast}
      {sheetPickerModal}

      <SkyHeader
        theme={activeTheme}
        periodBadge={periodBadge}
        activeNurse={activeViewNurse}
        primaryNurse={primaryNurse}
        onReturnToAfiz={() => setActiveTab('HARI_INI')}
        onQuickUpload={(files) => uploadFile(files)}
        isLoading={isLoading}
        loveStreak={loveStreak}
        onIncrementStreak={handleIncrementLoveStreak}
      />

      <main className="flex-1 max-w-xl w-full mx-auto px-3.5 pt-2">
        {error && activeTab !== 'UPLOAD_PIC' && (
          <div
            role="alert"
            className="mb-4 rounded-[20px] bg-[#FFE4E6] border border-[#FDA4AF] p-3.5 flex items-center justify-between gap-2 text-xs font-semibold text-[#9F1239]"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#E11D48]" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              className="p-1 hover:bg-[#FECDD3] rounded-full cursor-pointer"
              aria-label="Tutup pesan error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {activeTab === 'HARI_INI' && (
          <TabHariIniAfiz
            book={book}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            selectedNurse={primaryNurse}
            swaps={swaps}
            theme={activeTheme}
            onGoToPeekTab={() => setActiveTab('INTIP_PERAWAT')}
          />
        )}

        {activeTab === 'CEK_DOKTER' && (
          <TabCekDokter
            book={book}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            swaps={swaps}
            theme={activeTheme}
            onInspectNurse={(nurse) => {
              if (nurse.toLowerCase() === primaryNurse.toLowerCase()) {
                setActiveTab('HARI_INI');
              } else {
                setSelectedNurse(nurse);
                setActiveTab('INTIP_PERAWAT');
              }
            }}
          />
        )}

        {activeTab === 'INTIP_PERAWAT' && (
          <TabIntipPerawat
            book={book}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            peekedNurse={selectedNurse}
            onSelectPeekedNurse={setSelectedNurse}
            swaps={swaps}
            theme={activeTheme}
          />
        )}

        {activeTab === 'UPLOAD_PIC' && (
          <TabUploadPic
            book={book}
            periodBadge={periodBadge}
            selectedDate={selectedDate}
            selectedNurse={primaryNurse}
            swaps={swaps}
            theme={activeTheme}
            onUploadFile={uploadFile}
            onClearSchedule={clearSchedule}
            onAddSwap={addSwap}
            onRemoveSwap={removeSwap}
            onClearSwaps={clearSwaps}
            isLoading={isLoading}
            error={error}
            onDismissError={() => setError(null)}
          />
        )}
      </main>

      <FloatingScrollUsagi
        theme={activeTheme}
        activeTab={activeTab}
        loveStreak={loveStreak}
        onIncrementStreak={handleIncrementLoveStreak}
      />

      <FloatingDock
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        theme={activeTheme}
      />
    </div>
  );
};

export default App;
