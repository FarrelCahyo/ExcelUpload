import React, { useMemo, useState } from 'react';
import { Search, ChevronDown, ChevronUp, X, Star } from 'lucide-react';
import { NurseDaySummary, ParsedScheduleBook, SwapOverride } from '../../types/schedule';
import { getNurseDayView } from '../../utils/excelParser';
import { STORAGE_KEY_RECENT_PEEK } from '../../hooks/useScheduleStore';
import { getShiftTheme, SHIFT_THEMES, ShiftThemeToken } from '../../theme/shiftThemes';
import { TabHariIniAfiz } from './TabHariIniAfiz';
import { ShiftIcon, ShiftIconKind } from '../kawaii/ShiftIcon';

interface TabIntipPerawatProps {
  book: ParsedScheduleBook;
  selectedDate: string;
  onSelectDate: (dateISO: string) => void;
  peekedNurse: string;
  onSelectPeekedNurse: (nurse: string) => void;
  swaps?: SwapOverride[];
  theme?: ShiftThemeToken;
}

type NurseGroupFilter = 'ALL' | 'LEMBUR' | 'PAGI' | 'SORE' | 'OFF';

export const TabIntipPerawat: React.FC<TabIntipPerawatProps> = ({
  book,
  selectedDate,
  onSelectDate,
  peekedNurse,
  onSelectPeekedNurse,
  swaps = [],
  theme = SHIFT_THEMES.strawberry,
}) => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<NurseGroupFilter>('ALL');
  const [recentNurses, setRecentNurses] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_RECENT_PEEK);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed)
        ? parsed.filter((item): item is string => typeof item === 'string')
        : [];
    } catch {
      return [];
    }
  });

  const otherNurses = useMemo(
    () => book.allNurses.filter((n) => n.toLowerCase() !== 'afiz'),
    [book.allNurses]
  );

  const effectiveRecentNurses = useMemo(() => {
    const validLower = new Set(otherNurses.map((n) => n.toLowerCase()));
    const validSaved = recentNurses.filter((r) => validLower.has(r.toLowerCase()));
    return validSaved.length > 0 ? validSaved : otherNurses.slice(0, 5);
  }, [otherNurses, recentNurses]);

  const summariesByNurse = useMemo(() => {
    const map: Record<string, NurseDaySummary> = {};
    for (const n of otherNurses) {
      map[n] = getNurseDayView(book, selectedDate, n, swaps);
    }
    return map;
  }, [book, selectedDate, otherNurses, swaps]);

  const groupCounts = useMemo(() => {
    let lembur = 0;
    let pagi = 0;
    let sore = 0;
    let off = 0;
    for (const n of otherNurses) {
      const st = summariesByNurse[n]?.status;
      if (st === 'LEMBUR_2_SLOT') lembur++;
      else if (st === 'REGULER_PAGI') pagi++;
      else if (st === 'REGULER_SORE') sore++;
      else off++;
    }
    return { lembur, pagi, sore, off };
  }, [otherNurses, summariesByNurse]);

  const handlePickNurse = (nurse: string) => {
    onSelectPeekedNurse(nurse);
    setIsDrawerOpen(false);
    setSearchQuery('');
    setRecentNurses((prev) => {
      const next = [nurse, ...prev.filter((item) => item.toLowerCase() !== nurse.toLowerCase())].slice(0, 8);
      try {
        localStorage.setItem(STORAGE_KEY_RECENT_PEEK, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const quickStripNurses = useMemo(() => {
    const recentSet = new Set(effectiveRecentNurses.map((r) => r.toLowerCase()));
    return [...otherNurses].sort((a, b) => {
      if (a.toLowerCase() === peekedNurse.toLowerCase()) return -1;
      if (b.toLowerCase() === peekedNurse.toLowerCase()) return 1;
      const aRec = recentSet.has(a.toLowerCase()) ? 1 : 0;
      const bRec = recentSet.has(b.toLowerCase()) ? 1 : 0;
      if (aRec !== bRec) return bRec - aRec;
      const aSlots = summariesByNurse[a]?.slots.length || 0;
      const bSlots = summariesByNurse[b]?.slots.length || 0;
      if (aSlots !== bSlots) return bSlots - aSlots;
      return a.localeCompare(b, 'id');
    });
  }, [otherNurses, peekedNurse, effectiveRecentNurses, summariesByNurse]);

  const filteredDrawerNurses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return otherNurses.filter((n) => {
      const sum = summariesByNurse[n];
      if (groupFilter === 'LEMBUR' && sum?.status !== 'LEMBUR_2_SLOT') return false;
      if (groupFilter === 'PAGI' && sum?.status !== 'REGULER_PAGI') return false;
      if (groupFilter === 'SORE' && sum?.status !== 'REGULER_SORE') return false;
      if (groupFilter === 'OFF' && sum?.status !== 'CUTI_LP' && sum?.status !== 'LIBUR_OFF') {
        return false;
      }
      if (!q) return true;
      const inName = n.toLowerCase().includes(q);
      const inDoc = sum?.slots.some((s) => s.doctors.some((d) => d.toLowerCase().includes(q)));
      return inName || inDoc;
    });
  }, [otherNurses, summariesByNurse, groupFilter, searchQuery]);

  return (
    <div className="space-y-4">
      <section
        aria-label="Pemilih Rekan Perawat"
        className="rounded-[24px] p-3.5"
        style={{
          background: 'linear-gradient(180deg, #FFFFFF 0%, #FFFDFD 100%)',
          border: '1.5px solid rgba(255, 255, 255, 0.95)',
          boxShadow: theme.tonalShadow,
        }}
      >
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={theme.usagiAsset}
              alt=""
              aria-hidden="true"
              className="w-8 h-8 object-contain shrink-0"
            />
            <div className="min-w-0">
              <h2
                className="font-display text-sm font-bold truncate"
                style={{ color: theme.textPrimary }}
              >
                Intip Jadwal: <span style={{ color: theme.accent }}>{peekedNurse}</span>
              </h2>
              <p className="text-[10px] truncate" style={{ color: theme.textMuted }}>
                Pilih cepat di bawah atau filter {otherNurses.length} perawat
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsDrawerOpen((prev) => !prev)}
            className="shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-display font-bold text-[11px] transition cursor-pointer"
            style={
              isDrawerOpen
                ? { backgroundColor: theme.textPrimary, color: '#FFFFFF' }
                : {
                    backgroundColor: theme.pillSoftBg,
                    color: theme.accent,
                    border: `1px solid ${theme.borderCard}`,
                  }
            }
          >
            <Search className="w-3 h-3" />
            <span>{isDrawerOpen ? 'Tutup' : `Filter (${otherNurses.length})`}</span>
            {isDrawerOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>

        {/* Horizontal Carousel */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {quickStripNurses.map((nurse) => {
            const isSelected = nurse.toLowerCase() === peekedNurse.toLowerCase();
            const isRecent = effectiveRecentNurses.some((r) => r.toLowerCase() === nurse.toLowerCase());
            const sum = summariesByNurse[nurse];
            const nTheme = sum ? getShiftTheme(sum.status) : SHIFT_THEMES.matcha;

            let timeHint = sum?.leaveEntry ? sum.leaveEntry.type : 'Off';
            if (sum?.status === 'LEMBUR_2_SLOT') {
              timeHint = `${sum.slots[0]?.effectiveTime.slice(0, 2)}+${sum.slots[1]?.effectiveTime.slice(0, 2)}`;
            } else if (sum?.status === 'REGULER_PAGI' || sum?.status === 'REGULER_SORE') {
              timeHint = sum.slots[0]?.effectiveTime || '';
            }

            return (
              <button
                key={nurse}
                type="button"
                onClick={() => handlePickNurse(nurse)}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-[14px] px-2.5 py-1.5 transition-transform active:scale-95 cursor-pointer"
                style={
                  isSelected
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
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: isSelected ? '#FFFFFF' : nTheme.dotColor }}
                />
                <div className="text-left">
                  <div className="flex items-center gap-0.5 font-display font-bold text-[11px] leading-none">
                    <span>{nurse}</span>
                    {isRecent && !isSelected && (
                      <Star className="w-2.5 h-2.5 fill-[#F59E0B] text-[#F59E0B]" />
                    )}
                  </div>
                  <div
                    className="text-[9px] font-semibold tabular-nums mt-0.5 leading-none"
                    style={{ color: isSelected ? 'rgba(255,255,255,0.9)' : theme.textMuted }}
                  >
                    {timeHint}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Expandable Filter Drawer */}
        {isDrawerOpen && (
          <div
            className="mt-3 pt-3 border-t space-y-2.5"
            style={{ borderColor: theme.pillSoftBorder }}
          >
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: theme.accent }}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ketik nama perawat atau dokter..."
                className="w-full rounded-full pl-8 pr-8 py-2 text-[16px] font-medium focus:outline-none"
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
                  aria-label="Bersihkan pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  style={{ color: theme.textMuted }}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setGroupFilter('ALL')}
                className="rounded-full px-2.5 py-0.5 text-[10px] font-display font-bold cursor-pointer"
                style={
                  groupFilter === 'ALL'
                    ? { backgroundColor: theme.accent, color: '#FFFFFF' }
                    : { backgroundColor: theme.canvasBg, color: theme.textPrimary, border: `1px solid ${theme.borderCard}` }
                }
              >
                Semua ({otherNurses.length})
              </button>
              <button
                type="button"
                onClick={() => setGroupFilter('LEMBUR')}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-display font-bold cursor-pointer"
                style={
                  groupFilter === 'LEMBUR'
                    ? { backgroundColor: '#E11D48', color: '#FFFFFF' }
                    : { backgroundColor: '#FFE4EE', color: '#9F1239', border: '1px solid #FBCFE8' }
                }
              >
                <ShiftIcon kind="lembur" size={14} />
                <span>Lembur ({groupCounts.lembur})</span>
              </button>
              <button
                type="button"
                onClick={() => setGroupFilter('PAGI')}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-display font-bold cursor-pointer"
                style={
                  groupFilter === 'PAGI'
                    ? { backgroundColor: '#D97706', color: '#FFFFFF' }
                    : { backgroundColor: '#FEF3C7', color: '#4A2511', border: '1px solid #FDE68A' }
                }
              >
                <ShiftIcon kind="pagi" size={14} />
                <span>Pagi ({groupCounts.pagi})</span>
              </button>
              <button
                type="button"
                onClick={() => setGroupFilter('SORE')}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-display font-bold cursor-pointer"
                style={
                  groupFilter === 'SORE'
                    ? { backgroundColor: '#7E22CE', color: '#FFFFFF' }
                    : { backgroundColor: '#F3E8FF', color: '#3B1754', border: '1px solid #DDD6FE' }
                }
              >
                <ShiftIcon kind="sore" size={14} />
                <span>Sore ({groupCounts.sore})</span>
              </button>
              <button
                type="button"
                onClick={() => setGroupFilter('OFF')}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-display font-bold cursor-pointer"
                style={
                  groupFilter === 'OFF'
                    ? { backgroundColor: '#15803D', color: '#FFFFFF' }
                    : { backgroundColor: '#DCFCE7', color: '#143D2B', border: '1px solid #A7F3D0' }
                }
              >
                <ShiftIcon kind="cuti" size={14} />
                <span>Cuti/Off ({groupCounts.off})</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
              {filteredDrawerNurses.map((nurse) => {
                const sum = summariesByNurse[nurse];
                const nTheme = sum ? getShiftTheme(sum.status) : SHIFT_THEMES.matcha;
                const isSelected = nurse.toLowerCase() === peekedNurse.toLowerCase();

                let badgeText = 'Off';
                let badgeKind: ShiftIconKind = 'cuti';
                if (sum?.status === 'LEMBUR_2_SLOT') {
                  badgeKind = 'lembur';
                  badgeText = `${sum.slots[0]?.effectiveTime}+${sum.slots[1]?.effectiveTime}`;
                } else if (sum?.status === 'REGULER_PAGI') {
                  badgeKind = 'pagi';
                  badgeText = sum.slots[0]?.effectiveTime || '';
                } else if (sum?.status === 'REGULER_SORE') {
                  badgeKind = 'sore';
                  badgeText = sum.slots[0]?.effectiveTime || '';
                } else if (sum?.status === 'CUTI_LP') {
                  badgeKind = 'cuti';
                  badgeText = sum.leaveEntry?.rawText || 'Cuti';
                }

                const previewDoc =
                  sum?.slots[0]?.doctors[0] || sum?.slots[0]?.tasks[0] || '';

                return (
                  <button
                    key={nurse}
                    type="button"
                    onClick={() => handlePickNurse(nurse)}
                    className="rounded-[14px] p-2 text-left transition cursor-pointer flex flex-col justify-between"
                    style={{
                      backgroundColor: isSelected ? theme.pillSoftBg : theme.canvasBg,
                      border: isSelected
                        ? `1.5px solid ${theme.accent}`
                        : `1px solid ${theme.borderCard}`,
                    }}
                  >
                    <div className="min-w-0">
                      <div
                        className="font-display font-bold text-xs truncate"
                        style={{ color: theme.textPrimary }}
                      >
                        {nurse}
                      </div>
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold mt-0.5"
                        style={{
                          backgroundColor: nTheme.pillSoftBg,
                          color: nTheme.accent,
                        }}
                      >
                        <ShiftIcon kind={badgeKind} size={13} />
                        <span>{badgeText}</span>
                      </span>
                    </div>
                    {previewDoc && (
                      <div
                        className="text-[9px] font-medium truncate mt-1"
                        style={{ color: theme.textMuted }}
                      >
                        {previewDoc}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <TabHariIniAfiz
        book={book}
        selectedDate={selectedDate}
        onSelectDate={onSelectDate}
        selectedNurse={peekedNurse}
        swaps={swaps}
        theme={theme}
        isPeekMode
      />
    </div>
  );
};
