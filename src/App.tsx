import React, { useEffect, useMemo } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { useScheduleStore } from './hooks/useScheduleStore';
import { getNurseDayView } from './utils/excelParser';
import { getShiftTheme } from './theme/shiftThemes';
import { SkyHeader } from './components/layout/SkyHeader';
import { FloatingDock } from './components/layout/FloatingDock';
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
  } = useScheduleStore();

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    if (typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
  }, []);

  const activeViewNurse = activeTab === 'INTIP_PERAWAT' ? selectedNurse : 'Afiz';

  const activeSummary = useMemo(() => {
    if (!book || !selectedDate) return null;
    return getNurseDayView(book, selectedDate, activeViewNurse, swaps);
  }, [book, selectedDate, activeViewNurse, swaps]);

  const activeTheme = useMemo(
    () => getShiftTheme(activeSummary?.status ?? 'REGULER_PAGI'),
    [activeSummary]
  );

  if (!book) {
    return (
      <UploadWelcomeScreen
        onUploadFile={uploadFile}
        isLoading={isLoading}
        error={error}
      />
    );
  }

  return (
    <div
      className="min-h-screen flex flex-col pb-24 transition-colors duration-500"
      style={{ backgroundColor: activeTheme.canvasBg, color: activeTheme.textPrimary }}
    >
      <SkyHeader
        theme={activeTheme}
        periodBadge={periodBadge}
        activeNurse={activeViewNurse}
        onReturnToAfiz={() => setActiveTab('HARI_INI')}
        onQuickUpload={(files) => uploadFile(files)}
      />

      <main className="flex-1 max-w-xl w-full mx-auto px-3.5 pt-2">
        {error && (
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
            selectedNurse="Afiz"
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
              if (nurse.toLowerCase() === 'afiz') {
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
            selectedNurse="Afiz"
            swaps={swaps}
            theme={activeTheme}
            onUploadFile={uploadFile}
            onClearSchedule={clearSchedule}
            onAddSwap={addSwap}
            onRemoveSwap={removeSwap}
            onClearSwaps={clearSwaps}
            isLoading={isLoading}
          />
        )}
      </main>

      <FloatingDock
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        theme={activeTheme}
      />
    </div>
  );
};

export default App;
