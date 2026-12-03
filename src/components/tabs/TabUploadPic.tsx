import React, { useMemo, useRef, useState } from 'react';
import {
  Upload,
  Download,
  Trash2,
  FileSpreadsheet,
  Award,
  Bell,
  RefreshCw,
  ArrowLeftRight,
  Copy,
  Check,
} from 'lucide-react';
import { ParsedScheduleBook, SwapOverride } from '../../types/schedule';
import { formatSwapWhatsAppText, getNurseDayView } from '../../utils/excelParser';
import { SHIFT_THEMES, ShiftThemeToken } from '../../theme/shiftThemes';

interface TabUploadPicProps {
  book: ParsedScheduleBook;
  periodBadge: string;
  selectedDate: string;
  selectedNurse: string;
  swaps: SwapOverride[];
  theme?: ShiftThemeToken;
  onUploadFile: (files: FileList | File[]) => Promise<void>;
  onClearSchedule: () => void;
  onAddSwap: (swap: Omit<SwapOverride, 'id' | 'createdAt'>) => void;
  onRemoveSwap: (swapId: string) => void;
  onClearSwaps: () => void;
  isLoading: boolean;
}

export const TabUploadPic: React.FC<TabUploadPicProps> = ({
  book,
  periodBadge,
  selectedDate,
  selectedNurse,
  swaps,
  theme = SHIFT_THEMES.strawberry,
  onUploadFile,
  onClearSchedule,
  onAddSwap,
  onRemoveSwap,
  onClearSwaps,
  isLoading,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [swapDate, setSwapDate] = useState(selectedDate);
  const [swapSlotId, setSwapSlotId] = useState('');
  const [swapToNurse, setSwapToNurse] = useState('Endang');
  const [swapNote, setSwapNote] = useState('');
  const [copiedSwapId, setCopiedSwapId] = useState<string | null>(null);

  const sortedDates = useMemo(
    () => Object.keys(book.dates).sort().filter((d) => !book.dates[d].isSunday),
    [book.dates]
  );

  const daySlots = useMemo(() => {
    const day = book.dates[swapDate];
    if (!day) return [];
    return day.assignments.filter((a) => !a.isAllAssistants);
  }, [book.dates, swapDate]);

  const activeSlotId = useMemo(() => {
    if (daySlots.some((s) => s.slotId === swapSlotId)) return swapSlotId;
    const afizSlot = daySlots.find((s) => s.nurseName.toLowerCase() === 'afiz');
    return afizSlot?.slotId || daySlots[0]?.slotId || '';
  }, [daySlots, swapSlotId]);

  const activeSlot = daySlots.find((s) => s.slotId === activeSlotId);

  const otherNurses = useMemo(
    () =>
      book.allNurses.filter(
        (n) => !activeSlot || n.toLowerCase() !== activeSlot.nurseName.toLowerCase()
      ),
    [book.allNurses, activeSlot]
  );

  const handleExportCSV = () => {
    const allDates = Object.keys(book.dates).sort();
    const rows: string[][] = [
      [
        'Tanggal',
        'Hari',
        'Nama Perawat',
        'Status Harian',
        'Jam Masuk Slot 1',
        'Sumber Jam Slot 1',
        'Dokter Slot 1',
        'Tugas Slot 1',
        'Jam Masuk Slot 2 (Lembur)',
        'Dokter Slot 2 (Lembur)',
        'Tugas Slot 2 (Lembur)',
      ],
    ];

    for (const dISO of allDates) {
      const view = getNurseDayView(book, dISO, selectedNurse, swaps);
      const s1 = view.slots[0];
      const s2 = view.slots[1];
      rows.push([
        dISO,
        view.dayNameID,
        selectedNurse,
        view.status,
        s1?.effectiveTime || (view.leaveEntry ? view.leaveEntry.rawText : '-'),
        s1?.priorityRawNote || '-',
        s1?.doctors.join(' | ') || '-',
        s1?.tasks.join(' | ') || '-',
        s2?.effectiveTime || '-',
        s2?.doctors.join(' | ') || '-',
        s2?.tasks.join(' | ') || '-',
      ]);
    }

    const csvContent =
      '\uFEFF' +
      rows
        .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Rekap_Sheyla_${selectedNurse}_${book.monthLabel.replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateSwap = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSlot || !swapToNurse) return;
    onAddSwap({
      dateISO: swapDate,
      slotId: activeSlot.slotId,
      fromNurse: activeSlot.nurseName,
      toNurse: swapToNurse,
      note: swapNote.trim() || undefined,
    });
    setSwapNote('');
  };

  return (
    <div className="space-y-4 pb-8">
      {/* SECTION 1: REPLACE MODE SINGLE ACTIVE FILE */}
      <section
        className="rounded-[24px] p-4"
        style={{
          backgroundColor: theme.surfaceBg,
          border: `1.5px solid ${theme.borderCard}`,
          boxShadow: theme.tonalShadow,
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/kawaii/milk-bottle.webp"
              alt=""
              aria-hidden="true"
              className="w-9 h-9 object-contain"
            />
            <div>
              <h2
                className="font-display text-base font-bold"
                style={{ color: theme.textPrimary }}
              >
                Jadwal Aktif (1 File)
              </h2>
              <p className="text-[11px]" style={{ color: theme.textMuted }}>
                Unggah file .xlsx baru akan menggantikan jadwal lama secara bersih
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#4A2511] border border-[#FDE68A] font-display font-bold text-[11px] px-2.5 py-1 transition cursor-pointer"
            >
              <Download className="w-3 h-3" />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={onClearSchedule}
              className="inline-flex items-center gap-1 rounded-full bg-[#FFE4E6] hover:bg-[#FECDD3] text-[#9F1239] font-display font-bold text-[11px] px-2.5 py-1 transition cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Hapus</span>
            </button>
          </div>
        </div>

        {/* Single-File Replace Mode Dropzone */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="cursor-pointer rounded-[18px] border-2 border-dashed p-4 text-center transition-colors"
          style={{
            borderColor: theme.highlight,
            backgroundColor: theme.canvasBg,
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onUploadFile(e.target.files);
                e.target.value = '';
              }
            }}
          />
          <div className="flex justify-center mb-1.5">
            {isLoading ? (
              <RefreshCw className="w-6 h-6 animate-spin" style={{ color: theme.accent }} />
            ) : (
              <Upload className="w-6 h-6" style={{ color: theme.accent }} />
            )}
          </div>
          <div
            className="font-display font-bold text-xs sm:text-sm"
            style={{ color: theme.textPrimary }}
          >
            {isLoading ? 'Memproses Jadwal Baru...' : 'Tap untuk Ganti File Excel (.xlsx)'}
          </div>
          <p className="text-[10px] mt-0.5" style={{ color: theme.textMuted }}>
            Mode Replace Aktif: otomatis lompat ke hari ini atau tanggal pertama file
          </p>
        </div>

        {/* Active File Pill */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold" style={{ color: theme.textMuted }}>
            Aktif Sekarang:
          </span>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold"
            style={{
              backgroundColor: theme.pillSoftBg,
              color: theme.textPrimary,
              border: `1px solid ${theme.pillSoftBorder}`,
            }}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" style={{ color: theme.accent }} />
            <span>{periodBadge || book.sourceFiles[0]}</span>
          </span>
        </div>
      </section>

      {/* SECTION 2: SIMULASI TUKAR SLOT */}
      <section
        className="rounded-[24px] p-4"
        style={{
          backgroundColor: theme.surfaceBg,
          border: `1.5px solid ${theme.borderCard}`,
          boxShadow: theme.tonalShadow,
        }}
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4" style={{ color: theme.accent }} />
            <h2
              className="font-display text-sm font-bold"
              style={{ color: theme.textPrimary }}
            >
              Simulasi Tukar Slot (Lokal)
            </h2>
          </div>
          {swaps.length > 0 && (
            <button
              type="button"
              onClick={onClearSwaps}
              className="text-[11px] font-display font-bold underline cursor-pointer"
              style={{ color: theme.accent }}
            >
              Reset ({swaps.length})
            </button>
          )}
        </div>

        <form onSubmit={handleCreateSwap} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <select
            aria-label="Tanggal Tukar Slot"
            value={swapDate}
            onChange={(e) => setSwapDate(e.target.value)}
            className="rounded-[14px] px-3 py-2 text-[16px] font-semibold focus:outline-none"
            style={{
              backgroundColor: theme.canvasBg,
              color: theme.textPrimary,
              border: `1px solid ${theme.borderCard}`,
            }}
          >
            {sortedDates.map((d) => (
              <option key={d} value={d}>
                {book.dates[d].dayNameID}, {d}
              </option>
            ))}
          </select>

          <select
            aria-label="Slot yang Ditukar"
            value={activeSlotId}
            onChange={(e) => setSwapSlotId(e.target.value)}
            className="rounded-[14px] px-3 py-2 text-[16px] font-semibold focus:outline-none"
            style={{
              backgroundColor: theme.canvasBg,
              color: theme.textPrimary,
              border: `1px solid ${theme.borderCard}`,
            }}
          >
            {daySlots.map((s) => (
              <option key={s.slotId} value={s.slotId}>
                {s.nurseName} · {s.effectiveTime} ({s.doctors[0] || 'Operasional'})
              </option>
            ))}
          </select>

          <select
            aria-label="Pengganti Perawat"
            value={otherNurses.includes(swapToNurse) ? swapToNurse : otherNurses[0] || ''}
            onChange={(e) => setSwapToNurse(e.target.value)}
            className="rounded-[14px] px-3 py-2 text-[16px] font-semibold focus:outline-none"
            style={{
              backgroundColor: theme.canvasBg,
              color: theme.textPrimary,
              border: `1px solid ${theme.borderCard}`,
            }}
          >
            {otherNurses.map((n) => (
              <option key={n} value={n}>
                Digantikan: {n}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={swapNote}
            onChange={(e) => setSwapNote(e.target.value)}
            placeholder="Catatan tukar (opsional)..."
            className="rounded-[14px] px-3 py-2 text-[16px] font-medium focus:outline-none"
            style={{
              backgroundColor: theme.canvasBg,
              color: theme.textPrimary,
              border: `1px solid ${theme.borderCard}`,
            }}
          />

          <button
            type="submit"
            disabled={!activeSlot}
            className="sm:col-span-2 rounded-[14px] py-2 px-4 font-display font-bold text-xs text-white cursor-pointer disabled:opacity-50"
            style={{
              background: theme.buttonGradient,
              border: '1.5px solid rgba(255, 255, 255, 0.8)',
              boxShadow: theme.buttonShadow,
            }}
          >
            Terapkan Simulasi Tukar Slot
          </button>
        </form>

        {swaps.length > 0 && (
          <div className="mt-3 space-y-2">
            {swaps.map((sw) => (
              <div
                key={sw.id}
                className="rounded-[14px] p-2.5 flex items-center justify-between gap-2"
                style={{
                  backgroundColor: theme.pillSoftBg,
                  border: `1px solid ${theme.pillSoftBorder}`,
                }}
              >
                <div className="min-w-0 text-xs" style={{ color: theme.textPrimary }}>
                  <span className="font-display font-bold">
                    {sw.fromNurse} → {sw.toNurse}
                  </span>{' '}
                  <span className="text-[11px]" style={{ color: theme.textMuted }}>
                    ({sw.dateISO})
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      const text = formatSwapWhatsAppText(book, sw);
                      await navigator.clipboard?.writeText(text);
                      setCopiedSwapId(sw.id);
                      setTimeout(() => setCopiedSwapId(null), 1800);
                    }}
                    className="rounded-full px-2 py-1 text-[10px] font-bold bg-white cursor-pointer inline-flex items-center gap-1"
                    style={{ color: theme.accent }}
                  >
                    {copiedSwapId === sw.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>WA</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveSwap(sw.id)}
                    className="rounded-full p-1 bg-white text-[#9F1239] cursor-pointer"
                    aria-label="Hapus simulasi tukar"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 3: DAFTAR PIC BULANAN INTERNIS & DAHLIA */}
      <section
        className="rounded-[24px] p-4"
        style={{
          backgroundColor: theme.surfaceBg,
          border: `1.5px solid ${theme.borderCard}`,
          boxShadow: theme.tonalShadow,
        }}
      >
        <div className="flex items-center gap-2 mb-3">
          <Award className="w-4 h-4" style={{ color: theme.accent }} />
          <h2
            className="font-display text-sm font-bold"
            style={{ color: theme.textPrimary }}
          >
            Daftar PIC Bulanan Internis &amp; Dahlia
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {book.monthlyPICs.map((item, idx) => (
            <div
              key={idx}
              className="rounded-[16px] p-3 flex items-center gap-2.5"
              style={{
                backgroundColor: theme.canvasBg,
                border: `1px solid ${theme.pillSoftBorder}`,
              }}
            >
              <img
                src="/assets/kawaii/strawberry-glossy.webp"
                alt=""
                aria-hidden="true"
                className="w-6 h-6 object-contain shrink-0"
              />
              <div className="min-w-0">
                <div
                  className="text-[10px] font-bold uppercase tracking-wider"
                  style={{ color: theme.accent }}
                >
                  {item.category}
                </div>
                <div
                  className="font-display font-bold text-xs truncate"
                  style={{ color: theme.textPrimary }}
                >
                  Internis: {item.internisPic}
                </div>
                {item.dahliaPic && (
                  <div className="font-display font-bold text-[11px] text-[#7E22CE] truncate">
                    Dahlia: {item.dahliaPic}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 rounded-[16px] bg-[#FEF3C7] border border-[#FDE68A] px-3 py-2 flex items-center gap-2">
          <Bell className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
          <div className="text-[11px] text-[#4A2511] font-medium">
            <span className="font-display font-bold">Pengingat Mingguan:</span> {book.casePresentationNote}
          </div>
        </div>

        <div
          className="mt-2.5 rounded-[16px] px-3 py-2 flex items-center justify-center gap-1.5 text-[11px] font-display font-bold"
          style={{
            backgroundColor: theme.pillSoftBg,
            color: theme.accent,
            border: `1px solid ${theme.pillSoftBorder}`,
          }}
        >
          <img src="/assets/kawaii/heart-glossy.webp" alt="" aria-hidden="true" className="w-3.5 h-3.5 object-contain" />
          <span>Dibuat khusus dengan penuh sayang untuk Afiz</span>
          <img src="/assets/kawaii/heart-glossy.webp" alt="" aria-hidden="true" className="w-3.5 h-3.5 object-contain" />
        </div>
      </section>
    </div>
  );
};
