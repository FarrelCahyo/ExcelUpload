import React, { useMemo, useState } from 'react';
import { Check, Share2, Sparkles, Clock } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  DayOffCountdown,
  NurseDaySummary,
  SlotAssignment,
  TimePrioritySource,
} from '../../types/schedule';
import { ShiftThemeToken } from '../../theme/shiftThemes';
import { MilkCountdownWidget } from './MilkCountdownWidget';
import {
  CoquetteRibbonBow,
  MiniFloatingHeart,
  ScallopedLaceTrim,
  StethoscopeHeartBadge,
} from './CoquetteOrnaments';

interface KlinikPassCardProps {
  summary: NurseDaySummary;
  theme: ShiftThemeToken;
  countdown: DayOffCountdown | null;
  selectedNurse: string;
}

const MONTH_SHORT_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

function formatFullDateID(dateISO: string, dayNameID: string): string {
  const parts = dateISO.split('-');
  if (parts.length !== 3) return dateISO;
  const yyyy = parts[0];
  const mm = parseInt(parts[1], 10) - 1;
  const dd = parseInt(parts[2], 10);
  return `${dayNameID}, ${dd} ${MONTH_SHORT_ID[mm] || ''} ${yyyy}`;
}

function getPriorityShortLabel(source: TimePrioritySource, rawNote: string): string {
  switch (source) {
    case 'PRIO_1_DATE_CELL':
      return `Catatan Tanggal: ${rawNote}`;
    case 'PRIO_2_DAY_COL':
      return `Kolom Hari: ${rawNote}`;
    case 'PRIO_3_SHIFT_INDUK':
    default:
      return `Shift ${rawNote}`;
  }
}

function parseDoctorDisplay(rawDoctor: string): { mainName: string; tags: string[] } {
  const tags: string[] = [];
  let working = rawDoctor.trim();
  const patterns = [
    /\((C\+D|D\+C|C|D|9-17)\)/gi,
    /\b(C\+D|D\+C|9-17|sore|siang|Dahlia)\b/gi,
  ];
  for (const pat of patterns) {
    const matches = working.match(pat);
    if (matches) {
      for (const m of matches) {
        const clean = m.replace(/[()]/g, '').trim();
        if (!tags.includes(clean)) tags.push(clean);
      }
      working = working.replace(pat, '').trim();
    }
  }
  const trailingCD = working.match(/\s+([CD])$/);
  if (trailingCD) {
    tags.push(`Gedung ${trailingCD[1]}`);
    working = working.slice(0, working.length - trailingCD[0].length).trim();
  }
  return { mainName: working.replace(/\s+/g, ' ').trim() || rawDoctor, tags };
}

const StackedDoctorRows: React.FC<{
  doctors: string[];
  theme: ShiftThemeToken;
  heroSingle?: boolean;
}> = ({ doctors, theme, heroSingle = false }) => {
  if (doctors.length === 0) {
    return (
      <div
        className="rounded-2xl px-3.5 py-2.5 text-sm font-display font-bold"
        style={{
          backgroundColor: theme.canvasBg,
          color: theme.textPrimary,
          border: `1px solid ${theme.pillSoftBorder}`,
        }}
      >
        Tugas Koordinator / Operasional Klinik
      </div>
    );
  }

  // Condition A: 1 Slot — 1 Doctor (Hero Mode)
  if (heroSingle && doctors.length === 1) {
    const { mainName, tags } = parseDoctorDisplay(doctors[0]);
    return (
      <div
        data-testid="doctor-hero-single"
        className="rounded-2xl p-3.5 flex items-center justify-between gap-2.5"
        style={{
          backgroundColor: theme.canvasBg,
          border: `1px solid ${theme.pillSoftBorder}`,
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <StethoscopeHeartBadge
            bgColor={theme.pillSoftBg}
            borderColor={theme.pillSoftBorder}
            heartColor={theme.accent}
            strokeColor={theme.textPrimary}
            size={28}
          />
          <span
            className="font-display font-bold text-xl leading-snug break-words"
            style={{ color: theme.textPrimary }}
          >
            {mainName}
          </span>
        </div>
        {tags.length > 0 && (
          <div className="flex items-center gap-1 flex-wrap shrink-0">
            {tags.map((tg, idx) => (
              <span
                key={idx}
                className="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                style={{
                  backgroundColor: theme.surfaceBg,
                  color: theme.accent,
                  border: `1px solid ${theme.borderCard}`,
                }}
              >
                {tg}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Condition B (and dual-slot sub-rows): Stacked Doctor Rows (1 clean row per doctor)
  return (
    <div
      data-testid="doctor-stacked-rows"
      className="rounded-2xl p-2.5 space-y-1.5"
      style={{
        backgroundColor: theme.canvasBg,
        border: `1px solid ${theme.pillSoftBorder}`,
      }}
    >
      {doctors.map((doc, dIdx) => {
        const { mainName, tags } = parseDoctorDisplay(doc);
        return (
          <div
            key={dIdx}
            className="rounded-xl px-2.5 py-2 flex items-center justify-between gap-2"
            style={{
              backgroundColor: theme.surfaceBg,
              border: `1px solid ${theme.pillSoftBorder}`,
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <StethoscopeHeartBadge
                bgColor={theme.pillSoftBg}
                borderColor={theme.pillSoftBorder}
                heartColor={theme.accent}
                strokeColor={theme.textPrimary}
                size={22}
              />
              <span
                className="font-display font-bold text-[15px] leading-snug break-words"
                style={{ color: theme.textPrimary }}
              >
                {mainName}
              </span>
            </div>
            {tags.length > 0 && (
              <div className="flex items-center gap-1 flex-wrap shrink-0">
                {tags.map((tg, tIdx) => (
                  <span
                    key={tIdx}
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                    style={{
                      backgroundColor: theme.pillSoftBg,
                      color: theme.accent,
                      border: `1px solid ${theme.borderCard}`,
                    }}
                  >
                    {tg}
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export const KlinikPassCard: React.FC<KlinikPassCardProps> = ({
  summary,
  theme,
  countdown,
  selectedNurse,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [copiedWA, setCopiedWA] = useState(false);

  const isWorking = summary.slots.length > 0;
  const isLembur = summary.status === 'LEMBUR_2_SLOT';
  const primarySlot: SlotAssignment | undefined = summary.slots[0];

  const heroDisplayTime = useMemo(() => {
    if (isWorking && primarySlot) return primarySlot.effectiveTime;
    if (summary.status === 'CUTI_LP') return 'Cuti';
    return 'Libur';
  }, [isWorking, primarySlot, summary.status]);

  const infoTaskPills = useMemo(() => {
    const seen = new Set<string>();
    const items: Array<{ key: string; label: string; tag?: string }> = [];

    const pushUnique = (key: string, label: string, tag?: string) => {
      const norm = `${label.toLowerCase()}__${tag || ''}`;
      if (seen.has(norm)) return;
      seen.add(norm);
      items.push({ key, label, tag });
    };

    summary.slots.forEach((slot, sIdx) => {
      if (slot.dateNote) {
        pushUnique(`dn_${sIdx}`, slot.dateNote, 'Catatan');
      }
      slot.tasks.forEach((task, tIdx) => {
        pushUnique(
          `t_${sIdx}_${tIdx}`,
          task,
          summary.slots.length > 1 ? `Slot ${sIdx + 1}` : undefined
        );
      });
    });

    summary.sharedTasks.forEach((st, idx) => {
      pushUnique(`shared_${idx}`, st, 'Bersama');
    });

    return items;
  }, [summary]);

  const handleShareOrCopy = async () => {
    const dateLabel = formatFullDateID(summary.dateISO, summary.dayNameID);
    const lines: string[] = [
      `🐰🍓 *JADWAL DINAS ${selectedNurse.toUpperCase()}*`,
      `📅 *${dateLabel}*`,
    ];

    if (isLembur) {
      lines.push(`🍓✨ *STATUS: LEMBUR (2 SLOT Pagi & Sore)*`);
      summary.slots.forEach((s, i) => {
        lines.push(
          `\n*Slot ${i + 1} (${s.period === 'PAGI' ? '☀️ Pagi' : '🌙 Sore'}) — Masuk ${s.effectiveTime} WIB*`
        );
        lines.push(`🩺 Dokter: ${s.doctors.join(', ') || '-'}`);
        if (s.tasks.length > 0) lines.push(`🍓 Info Tugas: ${s.tasks.join(', ')}`);
      });
    } else if (primarySlot) {
      lines.push(
        `${primarySlot.period === 'PAGI' ? '☀️' : '🌙'} *Masuk Jam: ${primarySlot.effectiveTime} WIB* (${primarySlot.priorityRawNote})`
      );
      lines.push(`🩺 *Dokter:* ${primarySlot.doctors.join(', ') || '-'}`);
      if (primarySlot.tasks.length > 0) {
        lines.push(`🍓 *Info Tugas:* ${primarySlot.tasks.join(', ')}`);
      }
    } else if (summary.status === 'CUTI_LP') {
      lines.push(`🍵☁️ *STATUS: CUTI / LP* (${summary.leaveEntry?.rawText || 'Cuti'})`);
    } else {
      lines.push(`🍵☁️ *STATUS: LIBUR / OFF*`);
    }

    const text = lines.join('\n');
    try {
      await navigator.clipboard?.writeText(text);
    } catch {
      // Ignore clipboard failures in restricted test environments
    }
    setCopiedWA(true);
    window.setTimeout(() => setCopiedWA(false), 2200);
  };

  return (
    <div className="relative pt-2">
      {/* Coquette Ribbon Bow sitting delicately on top-left edge */}
      <CoquetteRibbonBow
        ribbonColor={theme.ribbon}
        accentColor={theme.accent}
        size={42}
        className="absolute -top-0.5 left-5 z-20 drop-shadow-[0_2px_4px_rgba(232,93,117,0.18)]"
      />

      <motion.article
        key={`${summary.dateISO}-${summary.status}`}
        initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
        aria-label="Klinik Pass Jadwal Hari Ini"
        className="relative rounded-[28px] p-4 sm:p-5 overflow-hidden transition-colors duration-300"
        style={{
          backgroundColor: theme.surfaceBg,
          border: `1.5px solid ${theme.borderCard}`,
          boxShadow: theme.tonalShadow,
        }}
      >
        {/* Top Meta Row: Date + Status Pill */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span
            className="font-display font-bold text-xs tracking-wide pl-1"
            style={{ color: theme.textMuted }}
          >
            {formatFullDateID(summary.dateISO, summary.dayNameID)}
          </span>
          <span
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-display font-bold text-[11px]"
            style={{
              backgroundColor: theme.pillSoftBg,
              color: theme.accent,
              border: `1px solid ${theme.pillSoftBorder}`,
            }}
          >
            {isLembur && <Sparkles className="w-3 h-3" />}
            <span>{theme.statusLabel}</span>
          </span>
        </div>

        {/* Lembur 2 Slot Sweet Banner */}
        {isLembur && (
          <div
            data-testid="lembur-banner"
            className="mt-2.5 rounded-2xl px-3 py-2 flex items-center justify-between gap-2"
            style={{
              backgroundColor: theme.pillSoftBg,
              border: `1px dashed ${theme.accent}`,
            }}
          >
            <div className="flex items-center gap-1.5 font-display font-bold text-xs" style={{ color: theme.accent }}>
              <Sparkles className="w-3.5 h-3.5" />
              <span>Lembur 2 Slot · Semangat ya!</span>
            </div>
            <MiniFloatingHeart color={theme.accent} size={13} />
          </div>
        )}

        {/* Top Area: Non-Lembur Hero Time OR Lembur Summary + Milk Countdown */}
        {!isLembur ? (
          <div className="mt-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-baseline gap-2 flex-wrap">
                <span
                  className="font-display font-bold text-[42px] sm:text-5xl leading-none tracking-tight tabular-nums"
                  style={{ color: theme.textPrimary }}
                  data-testid="klinik-pass-time"
                >
                  {heroDisplayTime}
                </span>
                {isWorking && (
                  <span
                    className="font-display font-bold text-xs"
                    style={{ color: theme.textMuted }}
                  >
                    WIB
                  </span>
                )}
              </div>

              {primarySlot && (
                <div className="mt-1.5 text-[11px] font-semibold" style={{ color: theme.textMuted }}>
                  {getPriorityShortLabel(primarySlot.prioritySource, primarySlot.priorityRawNote)}
                </div>
              )}
            </div>

            <MilkCountdownWidget countdown={countdown} theme={theme} />
          </div>
        ) : (
          <div className="mt-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div
                className="font-display font-bold text-2xl leading-tight tabular-nums"
                style={{ color: theme.textPrimary }}
                data-testid="klinik-pass-time"
              >
                {summary.slots[0]?.effectiveTime} &amp; {summary.slots[1]?.effectiveTime}
                <span className="text-xs font-bold ml-1.5" style={{ color: theme.textMuted }}>
                  WIB
                </span>
              </div>
              <p className="text-[11px] font-semibold mt-0.5" style={{ color: theme.textMuted }}>
                Pegang 2 slot pagi &amp; sore hari ini
              </p>
            </div>
            <MilkCountdownWidget countdown={countdown} theme={theme} />
          </div>
        )}

        {/* Condition-adaptive Doctor / Leave Sections */}
        <div className="mt-3.5 space-y-2.5">
          {isLembur ? (
            summary.slots.map((slot, sIdx) => (
              <div
                key={slot.slotId}
                data-testid={`lembur-slot-${sIdx + 1}`}
                className="rounded-[20px] p-3 space-y-2"
                style={{
                  backgroundColor: theme.pillSoftBg,
                  border: `1px solid ${theme.pillSoftBorder}`,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-display font-bold text-[11px]"
                    style={{
                      backgroundColor: theme.surfaceBg,
                      color: theme.accent,
                      border: `1px solid ${theme.borderCard}`,
                    }}
                  >
                    {sIdx === 0 ? '☀️ Slot 1 (Pagi)' : '🌙 Slot 2 (Sore)'}
                  </span>

                  <span
                    className="inline-flex items-center gap-1 font-display font-bold text-sm tabular-nums"
                    style={{ color: theme.textPrimary }}
                  >
                    <Clock className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                    <span>{slot.effectiveTime} WIB</span>
                  </span>
                </div>

                <StackedDoctorRows doctors={slot.doctors} theme={theme} />
              </div>
            ))
          ) : isWorking && primarySlot ? (
            <StackedDoctorRows
              doctors={primarySlot.doctors}
              theme={theme}
              heroSingle={primarySlot.doctors.length === 1}
            />
          ) : (
            <div
              className="rounded-2xl p-3.5"
              style={{
                backgroundColor: theme.canvasBg,
                border: `1px solid ${theme.pillSoftBorder}`,
              }}
            >
              <div
                className="font-display font-bold text-base"
                style={{ color: theme.textPrimary }}
              >
                {summary.status === 'CUTI_LP'
                  ? `${selectedNurse} Sedang Cuti / LP`
                  : `${selectedNurse} Libur / Off`}
              </div>
              <p className="text-xs font-medium mt-0.5" style={{ color: theme.textMuted }}>
                {summary.leaveEntry
                  ? `Keterangan: "${summary.leaveEntry.rawText}" — selamat istirahat penuh!`
                  : summary.isSunday
                  ? 'Hari Minggu libur — selamat istirahat dan isi energi!'
                  : 'Tidak ada jadwal poli pada tanggal ini.'}
              </p>
            </div>
          )}
        </div>

        {/* Ticket Perforation Divider + Delicate Scalloped Lace Accent */}
        <div className="relative my-4 flex flex-col justify-center" aria-hidden="true">
          <div className="relative flex items-center">
            <span
              className="absolute -left-7 w-6 h-6 rounded-full"
              style={{
                backgroundColor: theme.canvasBg,
                borderRight: `1.5px solid ${theme.borderCard}`,
              }}
            />
            <div
              className="w-full border-t-2 border-dashed"
              style={{ borderColor: theme.borderCard }}
            />
            <span
              className="absolute -right-7 w-6 h-6 rounded-full"
              style={{
                backgroundColor: theme.canvasBg,
                borderLeft: `1.5px solid ${theme.borderCard}`,
              }}
            />
          </div>
          <ScallopedLaceTrim
            fillColor={theme.pillSoftBg}
            strokeColor={theme.pillSoftBorder}
            className="mt-1 opacity-75"
          />
        </div>

        {/* Read-Only Info Tugas Pills (Strictly NO Checklist / NO Checkbox, tactile jelly tap) */}
        <div className="space-y-2" data-testid="info-tugas-section">
          <div className="flex items-center justify-between gap-2">
            <h2
              className="font-display font-bold text-sm"
              style={{ color: theme.textPrimary }}
            >
              Info Tugas
            </h2>
            <span
              className="text-[10px] font-semibold"
              style={{ color: theme.textMuted }}
            >
              {infoTaskPills.length > 0 ? `${infoTaskPills.length} catatan` : 'Poli reguler'}
            </span>
          </div>

          {infoTaskPills.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {infoTaskPills.map((item) => (
                <motion.span
                  key={item.key}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold select-none"
                  style={{
                    backgroundColor: theme.pillSoftBg,
                    color: theme.textPrimary,
                    border: `1px solid ${theme.pillSoftBorder}`,
                  }}
                >
                  <img
                    src="/assets/kawaii/strawberry-glossy.webp"
                    alt=""
                    aria-hidden="true"
                    className="w-4 h-4 object-contain shrink-0"
                  />
                  <span>{item.label}</span>
                  {item.tag && (
                    <span
                      className="rounded-full px-1.5 py-0.2 text-[9px] font-bold"
                      style={{
                        backgroundColor: theme.surfaceBg,
                        color: theme.accent,
                      }}
                    >
                      {item.tag}
                    </span>
                  )}
                </motion.span>
              ))}
            </div>
          ) : (
            <p className="text-xs font-medium" style={{ color: theme.textMuted }}>
              Tidak ada tugas tambahan khusus pada tanggal ini.
            </p>
          )}
        </div>

        {/* 1-Click Share / Copy Button with Soft Pink Gradient & Coquette Heart */}
        <motion.button
          type="button"
          onClick={handleShareOrCopy}
          whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 360, damping: 22 }}
          className="mt-4 w-full rounded-[18px] py-3 px-4 flex items-center justify-center gap-2 font-display font-bold text-sm text-white cursor-pointer"
          style={{
            background: copiedWA
              ? 'linear-gradient(135deg, #34A87B 0%, #2D936C 100%)'
              : theme.buttonGradient,
            boxShadow: copiedWA
              ? '0 8px 20px -4px rgba(45, 147, 108, 0.30)'
              : theme.buttonShadow,
          }}
        >
          {copiedWA ? (
            <>
              <Check className="w-4 h-4" />
              <span>Jadwal Disalin ke Clipboard!</span>
            </>
          ) : (
            <>
              <MiniFloatingHeart color="#FFFDFC" size={14} />
              <span>Bagikan Jadwal</span>
              <Share2 className="w-4 h-4" />
            </>
          )}
        </motion.button>
      </motion.article>
    </div>
  );
};
