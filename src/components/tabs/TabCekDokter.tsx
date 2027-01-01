import React, { useMemo, useState } from 'react';
import { Search, Clock, Crown, X } from 'lucide-react';
import { ParsedScheduleBook, SwapOverride } from '../../types/schedule';
import { applySwapsToDayAssignments } from '../../utils/excelParser';
import { formatFullDateID, formatShortDateID } from '../../utils/dateFormat';
import { SHIFT_THEMES, ShiftThemeToken } from '../../theme/shiftThemes';
import { getDoctorAvatarAsset } from '../../utils/doctorAvatar';
import { ShiftIcon } from '../kawaii/ShiftIcon';

interface TabCekDokterProps {
  book: ParsedScheduleBook;
  selectedDate: string;
  onSelectDate: (dateISO: string) => void;
  swaps: SwapOverride[];
  theme?: ShiftThemeToken;
  onInspectNurse: (nurseName: string) => void;
}

export const TabCekDokter: React.FC<TabCekDokterProps> = ({
  book,
  selectedDate,
  onSelectDate,
  swaps,
  theme = SHIFT_THEMES.strawberry,
  onInspectNurse,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [periodFilter, setPeriodFilter] = useState<'ALL' | 'PAGI' | 'SORE'>('ALL');

  const sortedDates = useMemo(
    () => Object.keys(book.dates).sort().filter((d) => !book.dates[d].isSunday),
    [book.dates]
  );

  const daySchedule = book.dates[selectedDate];

  const effectiveSlots = useMemo(() => {
    if (!daySchedule) return [];
    return applySwapsToDayAssignments(daySchedule.assignments, selectedDate, swaps).sort(
      (a, b) => a.effectiveTimeMinutes - b.effectiveTimeMinutes
    );
  }, [daySchedule, selectedDate, swaps]);

  const filteredSlots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return effectiveSlots.filter((slot) => {
      if (periodFilter !== 'ALL' && slot.period !== periodFilter) return false;
      if (!q) return true;
      const inDoc = slot.doctors.some((d) => d.toLowerCase().includes(q));
      const inNurse = slot.nurseName.toLowerCase().includes(q);
      const inTask = slot.tasks.some((t) => t.toLowerCase().includes(q));
      return inDoc || inNurse || inTask;
    });
  }, [effectiveSlots, periodFilter, searchQuery]);

  return (
    <div className="space-y-4 pb-8">
      {/* Search & Filter Card */}
      <section
        className="rounded-[24px] p-4"
        style={{
          background: 'linear-gradient(180deg, #FFFFFF 0%, #FFFDFD 100%)',
          border: '1.5px solid rgba(255, 255, 255, 0.95)',
          boxShadow: theme.tonalShadow,
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
          <div className="min-w-0">
            <h2
              className="font-display text-base font-bold"
              style={{ color: theme.textPrimary }}
            >
              Direktori Dokter Harian
            </h2>
            <p className="text-[11px] truncate" style={{ color: theme.textMuted }}>
              Jadwal poli tanggal{' '}
              <span className="font-bold" style={{ color: theme.accent }}>
                {formatFullDateID(selectedDate, daySchedule?.dayNameID)}
              </span>
            </p>
          </div>

          <select
            aria-label="Pilih Tanggal Direktori"
            value={selectedDate}
            onChange={(e) => onSelectDate(e.target.value)}
            className="w-full sm:w-auto shrink-0 rounded-full px-3 py-1.5 font-display font-bold text-[16px] leading-tight focus:outline-none cursor-pointer"
            style={{
              backgroundColor: theme.pillSoftBg,
              color: theme.textPrimary,
              border: `1px solid ${theme.borderCard}`,
            }}
          >
            {sortedDates.map((d) => (
              <option key={d} value={d}>
                {formatShortDateID(d, book.dates[d].dayNameID)}
              </option>
            ))}
          </select>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
            style={{ color: theme.accent }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama dokter, asisten, atau tugas..."
            className="w-full rounded-[16px] pl-10 pr-9 py-2 text-[16px] font-medium focus:outline-none transition-colors"
            style={{
              backgroundColor: theme.canvasBg,
              color: theme.textPrimary,
              border: `1px solid ${theme.borderCard}`,
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
              style={{ color: theme.textMuted }}
              aria-label="Bersihkan pencarian"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Period Filter Pills */}
        <div className="flex items-center justify-between gap-2 mt-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPeriodFilter('ALL')}
              className="rounded-full px-3 py-1 text-[11px] font-display font-bold transition cursor-pointer"
              style={
                periodFilter === 'ALL'
                  ? {
                      background: theme.buttonGradient,
                      color: '#FFFFFF',
                      border: '1.5px solid #FFFFFF',
                      boxShadow: theme.buttonShadow,
                    }
                  : {
                      backgroundColor: theme.canvasBg,
                      color: theme.textPrimary,
                      border: `1px solid ${theme.borderCard}`,
                    }
              }
            >
              Semua ({effectiveSlots.length})
            </button>
            <button
              type="button"
              onClick={() => setPeriodFilter('PAGI')}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-display font-bold transition cursor-pointer"
              style={
                periodFilter === 'PAGI'
                  ? { backgroundColor: '#D97706', color: '#FFFFFF' }
                  : {
                      backgroundColor: '#FEF3C7',
                      color: '#4A2511',
                      border: '1px solid #FDE68A',
                    }
              }
            >
              <ShiftIcon kind="pagi" size={16} />
              <span>Pagi</span>
            </button>
            <button
              type="button"
              onClick={() => setPeriodFilter('SORE')}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-display font-bold transition cursor-pointer"
              style={
                periodFilter === 'SORE'
                  ? { backgroundColor: '#7E22CE', color: '#FFFFFF' }
                  : {
                      backgroundColor: '#F3E8FF',
                      color: '#3B1754',
                      border: '1px solid #DDD6FE',
                    }
              }
            >
              <ShiftIcon kind="sore" size={16} />
              <span>Sore</span>
            </button>
          </div>

          <span className="text-[11px] font-semibold" style={{ color: theme.textMuted }}>
            {filteredSlots.length} slot
          </span>
        </div>
      </section>

      {/* Doctor & Nurse Cards */}
      {filteredSlots.length === 0 ? (
        <div
          className="rounded-[24px] p-6 text-center"
          style={{
            backgroundColor: theme.surfaceBg,
            border: `1.5px solid ${theme.borderCard}`,
            boxShadow: theme.tonalShadow,
          }}
        >
          <img
            src="/assets/kawaii/usagi-sleepy.webp"
            alt=""
            aria-hidden="true"
            className="w-16 h-16 object-contain mx-auto mb-2"
          />
          <div className="font-display font-bold text-xs" style={{ color: theme.textPrimary }}>
            Tidak ditemukan hasil untuk &ldquo;{searchQuery}&rdquo;
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filteredSlots.map((slot) => {
            const isAfiz = slot.nurseName.toLowerCase() === 'afiz';
            const slotTheme =
              slot.period === 'PAGI' ? SHIFT_THEMES.buttercream : SHIFT_THEMES.twilight;

            return (
              <div
                key={slot.slotId}
                className="rounded-[22px] p-3.5 flex flex-col justify-between"
                style={{
                  backgroundColor: theme.surfaceBg,
                  border: isAfiz
                    ? `2px solid ${theme.highlight}`
                    : `1.5px solid ${slotTheme.borderCard}`,
                  boxShadow: slotTheme.tonalShadow,
                }}
              >
                <div>
                  <div
                    className="flex items-center justify-between gap-2 pb-2.5 border-b"
                    style={{ borderColor: slotTheme.pillSoftBorder }}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-display font-bold text-white tabular-nums"
                        style={{ backgroundColor: slotTheme.accent }}
                      >
                        <Clock className="w-3 h-3" />
                        <span>{slot.effectiveTime}</span>
                      </span>
                      <span
                        className="text-[10px] font-medium truncate max-w-[92px]"
                        style={{ color: theme.textMuted }}
                      >
                        ({slot.priorityRawNote})
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onInspectNurse(slot.nurseName)}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-display font-bold transition-transform active:scale-95 cursor-pointer"
                      style={
                        isAfiz
                          ? {
                              backgroundColor: '#FFE4EE',
                              color: '#E11D48',
                              border: '1px solid #FBCFE8',
                            }
                          : {
                              backgroundColor: slotTheme.pillSoftBg,
                              color: slotTheme.textPrimary,
                              border: `1px solid ${slotTheme.pillSoftBorder}`,
                            }
                      }
                    >
                      <span>{slot.nurseName}</span>
                      {isAfiz && <Crown className="w-3 h-3 text-[#E11D48]" />}
                    </button>
                  </div>

                  {/* Doctors List */}
                  <div className="mt-2.5 space-y-1.5">
                    {slot.doctors.length > 0 ? (
                      slot.doctors.map((doc, i) => (
                        <div
                          key={i}
                          className="rounded-[14px] px-2.5 py-2 flex items-center gap-2"
                          style={{
                            backgroundColor: slotTheme.canvasBg,
                            border: `1px solid ${slotTheme.pillSoftBorder}`,
                          }}
                        >
                          <img
                            src="/assets/kawaii/heart-glossy.webp"
                            alt=""
                            aria-hidden="true"
                            className="w-3 h-3 object-contain shrink-0"
                          />
                          <img
                            src={getDoctorAvatarAsset(doc)}
                            alt={`Avatar ${doc}`}
                            className="w-6 h-6 rounded-full object-cover shrink-0 border border-white drop-shadow-[0_2px_4px_rgba(244,114,182,0.2)]"
                          />
                          <span
                            className="font-display font-bold text-xs"
                            style={{ color: theme.textPrimary }}
                          >
                            {doc}
                          </span>
                        </div>
                      ))
                    ) : (
                      <div
                        className="rounded-[14px] px-3 py-2 text-[11px] font-semibold"
                        style={{
                          backgroundColor: slotTheme.canvasBg,
                          color: theme.textMuted,
                        }}
                      >
                        Slot Operasional / Koordinator Klinik
                      </div>
                    )}
                  </div>
                </div>

                {/* Companion Tasks (Read-Only Pastel Badges) */}
                {(slot.tasks.length > 0 || slot.dateNote) && (
                  <div
                    className="mt-2.5 pt-2 border-t flex flex-wrap gap-1"
                    style={{ borderColor: slotTheme.pillSoftBorder }}
                  >
                    {slot.dateNote && (
                      <span className="rounded-full bg-[#FFE4E6] text-[#9F1239] px-2 py-0.5 text-[10px] font-bold">
                        {slot.dateNote}
                      </span>
                    )}
                    {slot.tasks.map((t, i) => (
                      <span
                        key={i}
                        className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                        style={{
                          backgroundColor: slotTheme.pillSoftBg,
                          color: slotTheme.textPrimary,
                        }}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
