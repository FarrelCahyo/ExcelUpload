import React, { useMemo, useState } from 'react';
import { Check, AlertCircle } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  DayOffCountdown,
  NurseDaySummary,
  SlotAssignment,
  TimePrioritySource,
} from '../../types/schedule';
import { ShiftThemeToken } from '../../theme/shiftThemes';
import { getDoctorAvatarAsset } from '../../utils/doctorAvatar';
import { formatFullDateID } from '../../utils/dateFormat';
import { MilkCountdownWidget } from './MilkCountdownWidget';
import { ShiftIcon, ShiftIconKind } from './ShiftIcon';

interface KlinikPassCardProps {
  summary: NurseDaySummary;
  theme: ShiftThemeToken;
  countdown: DayOffCountdown | null;
  selectedNurse: string;
}

function withRgbaAlpha(color: string, alpha: number): string {
  const m = color.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (!m) return color;
  return `rgba(${m[1]}, ${m[2]}, ${m[3]}, ${alpha})`;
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

const DoctorSlotCard: React.FC<{
  slotTitle: string;
  slotIconKind: ShiftIconKind;
  slotTime: string;
  doctors: string[];
  theme: ShiftThemeToken;
  heroSingle?: boolean;
  testId?: string;
  doctorListTestId?: string;
}> = ({
  slotTitle,
  slotIconKind,
  slotTime,
  doctors,
  theme,
  heroSingle = false,
  testId,
  doctorListTestId,
}) => (
  <div
    data-testid={testId}
    className="rounded-[18px] overflow-hidden transition-colors duration-300"
    style={{
      backgroundColor: theme.slotBg,
      border: `1.5px solid ${theme.slotBorder}`,
      boxShadow: `0 4px 12px ${withRgbaAlpha(theme.cardGlow, 0.08)}`,
    }}
  >
    <div
      className="px-3.5 py-2 flex items-center justify-between gap-2 text-[13px] font-extrabold"
      style={{ backgroundColor: theme.slotHead, color: theme.textPrimary }}
    >
      <span className="inline-flex items-center gap-1.5">
        <ShiftIcon kind={slotIconKind} size={18} />
        <span>{slotTitle}</span>
      </span>
      <span className="font-display font-bold text-[12.5px] tabular-nums opacity-90">
        {slotTime}
      </span>
    </div>

    <div
      data-testid={doctorListTestId}
      className="px-3 py-2.5 flex flex-col gap-2"
    >
      {doctors.length === 0 ? (
        <div
          className="text-[13px] font-bold py-0.5"
          style={{ color: theme.textMuted }}
        >
          Tugas Koordinator / Operasional Klinik
        </div>
      ) : heroSingle && doctors.length === 1 ? (
        (() => {
          const { mainName, tags } = parseDoctorDisplay(doctors[0]);
          const avatarSrc = getDoctorAvatarAsset(mainName);
          return (
            <div className="flex items-center justify-between gap-2.5 py-0.5">
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src="/assets/kawaii/heart-glossy.webp"
                  alt=""
                  aria-hidden="true"
                  className="w-3.5 h-3.5 object-contain shrink-0"
                />
                <img
                  src={avatarSrc}
                  alt={`Avatar ${mainName}`}
                  className="w-8 h-8 rounded-full object-cover shrink-0 border-[1.5px] border-white drop-shadow-[0_2px_4px_rgba(244,114,182,0.22)]"
                />
                <span
                  className="font-display font-extrabold text-[17px] leading-snug break-words"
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
                      className="rounded-full px-2 py-0.5 text-[10.5px] font-bold bg-white"
                      style={{
                        color: theme.textMuted,
                        border: `1px solid ${theme.slotBorder}`,
                      }}
                    >
                      {tg}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })()
      ) : (
        doctors.map((doc, dIdx) => {
          const { mainName, tags } = parseDoctorDisplay(doc);
          const avatarSrc = getDoctorAvatarAsset(mainName);
          return (
            <div
              key={dIdx}
              className="flex items-center justify-between gap-2 text-[13.5px] font-bold"
              style={{ color: theme.textPrimary }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src="/assets/kawaii/heart-glossy.webp"
                  alt=""
                  aria-hidden="true"
                  className="w-3.5 h-3.5 object-contain shrink-0"
                />
                <img
                  src={avatarSrc}
                  alt={`Avatar ${mainName}`}
                  className="w-7 h-7 rounded-full object-cover shrink-0 border-[1.5px] border-white drop-shadow-[0_2px_4px_rgba(244,114,182,0.22)]"
                />
                <span className="break-words leading-snug">{mainName}</span>
              </div>
              {tags.length > 0 && (
                <div className="flex items-center gap-1 flex-wrap shrink-0">
                  {tags.map((tg, tIdx) => (
                    <span
                      key={tIdx}
                      className="rounded-full px-2 py-0.5 text-[10.5px] font-bold bg-white"
                      style={{
                        color: theme.textMuted,
                        border: `1px solid ${theme.slotBorder}`,
                      }}
                    >
                      {tg}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  </div>
);

export const KlinikPassCard: React.FC<KlinikPassCardProps> = ({
  summary,
  theme,
  countdown,
  selectedNurse,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');

  const isWorking = summary.slots.length > 0;
  const isLembur = summary.status === 'LEMBUR_2_SLOT';
  const primarySlot: SlotAssignment | undefined = summary.slots[0];
  const secondarySlot: SlotAssignment | undefined = summary.slots[1];

  const heroDisplayTime = useMemo(() => {
    if (isWorking && primarySlot) return `${primarySlot.effectiveTime} WIB`;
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
      `*JADWAL DINAS ${selectedNurse.toUpperCase()}*`,
      `${dateLabel}`,
    ];

    if (isLembur) {
      lines.push('*STATUS: LEMBUR (2 SLOT Pagi & Sore)*');
      summary.slots.forEach((s, i) => {
        lines.push(
          `\n*Slot ${i + 1} (${s.period === 'PAGI' ? 'Pagi' : 'Lembur'}) — Masuk ${s.effectiveTime} WIB*`
        );
        lines.push(`Dokter: ${s.doctors.join(', ') || '-'}`);
        if (s.tasks.length > 0) lines.push(`Info Tugas: ${s.tasks.join(', ')}`);
      });
    } else if (primarySlot) {
      lines.push(
        `*Masuk Jam: ${primarySlot.effectiveTime} WIB* (${primarySlot.priorityRawNote})`
      );
      lines.push(`*Dokter:* ${primarySlot.doctors.join(', ') || '-'}`);
      if (primarySlot.tasks.length > 0) {
        lines.push(`*Info Tugas:* ${primarySlot.tasks.join(', ')}`);
      }
    } else if (summary.status === 'CUTI_LP') {
      lines.push(`*STATUS: CUTI / LP* (${summary.leaveEntry?.rawText || 'Cuti'})`);
    } else {
      lines.push('*STATUS: LIBUR / OFF*');
    }

    const text = lines.join('\n');
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard unavailable');
      }
      await navigator.clipboard.writeText(text);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('error');
    }
    window.setTimeout(() => setCopyStatus('idle'), 2200);
  };

  return (
    <div className="relative pt-2">
      <motion.article
        key={`${summary.dateISO}-${summary.status}`}
        initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
        aria-label="Klinik Pass Jadwal Hari Ini"
        className="relative rounded-[28px] px-4 pt-[18px] pb-4 transition-shadow duration-300"
        style={{
          background: 'linear-gradient(180deg, #FFFFFF 0%, #FFFDFD 100%)',
          border: '1.5px solid rgba(255, 255, 255, 0.95)',
          boxShadow: theme.tonalShadow,
        }}
      >
        {/* 3D Coquette Ribbon Bow tilted on top-right corner */}
        <img
          src="/assets/kawaii/ribbon-bow.webp"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -top-5 -right-2.5 w-[70px] h-[70px] rotate-12 object-contain z-20 drop-shadow-[0_6px_10px_rgba(236,72,153,0.22)]"
        />

        {/* Ticket Circular Notches Left & Right */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-[9px] top-[112px] w-[18px] h-[18px] rounded-full transition-colors duration-300"
          style={{
            backgroundColor: theme.canvasBg,
            boxShadow: `inset 0 0 6px ${theme.cardGlow}`,
          }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-[9px] top-[112px] w-[18px] h-[18px] rounded-full transition-colors duration-300"
          style={{
            backgroundColor: theme.canvasBg,
            boxShadow: `inset 0 0 6px ${theme.cardGlow}`,
          }}
        />

        {/* Top Date Caption */}
        <div
          className="text-[11px] font-bold tracking-wide mb-1"
          style={{ color: theme.textMuted }}
        >
          {formatFullDateID(summary.dateISO, summary.dayNameID)}
        </div>

        {/* Ticket Top Row: Hero Time + Status Pill | Milk Countdown Widget */}
        <div className="flex items-start justify-between gap-2.5 mb-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className="font-display font-extrabold text-[25px] sm:text-[28px] leading-[1.05] tracking-[-0.02em] tabular-nums whitespace-nowrap"
                style={{ color: theme.textPrimary }}
                data-testid="klinik-pass-time"
              >
                {heroDisplayTime}
              </span>
              {!isWorking && <ShiftIcon kind="cuti" size={24} />}
              {isLembur && secondarySlot && (
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11.5px] font-extrabold tabular-nums whitespace-nowrap"
                  style={{
                    backgroundColor: theme.pillSoftBg,
                    color: theme.textPrimary,
                    boxShadow: 'inset 0 1px 2px rgba(255, 255, 255, 0.85)',
                  }}
                >
                  + {secondarySlot.effectiveTime}
                </span>
              )}
            </div>

            <div className="mt-2 flex items-center flex-wrap gap-1.5">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-extrabold"
                style={{
                  backgroundColor: theme.pillSoftBg,
                  color: theme.textPrimary,
                  boxShadow: 'inset 0 1px 2px rgba(255, 255, 255, 0.9), 0 3px 8px rgba(244, 114, 182, 0.12)',
                }}
              >
                <img
                  src={theme.shiftIconAsset}
                  alt=""
                  aria-hidden="true"
                  className="w-[18px] h-[18px] object-contain shrink-0"
                />
                <span>{theme.statusLabel}</span>
              </span>

              {primarySlot && (
                <span
                  className="text-[10.5px] font-semibold"
                  style={{ color: theme.textMuted }}
                >
                  {getPriorityShortLabel(primarySlot.prioritySource, primarySlot.priorityRawNote)}
                </span>
              )}
            </div>
          </div>

          <MilkCountdownWidget countdown={countdown} theme={theme} />
        </div>

        {/* Lembur Sweet Banner */}
        {isLembur && (
          <div
            data-testid="lembur-banner"
            className="mb-2.5 rounded-2xl px-3 py-1.5 flex items-center justify-between gap-2"
            style={{
              backgroundColor: theme.pillSoftBg,
              border: `1px dashed ${theme.accent}`,
            }}
          >
            <div
              className="flex items-center gap-1.5 font-display font-bold text-xs"
              style={{ color: theme.accent }}
            >
              <ShiftIcon kind="lembur" size={18} />
              <span>Lembur 2 Slot · Semangat ya!</span>
            </div>
            <img
              src="/assets/kawaii/heart-glossy.webp"
              alt=""
              aria-hidden="true"
              className="w-3.5 h-3.5 object-contain"
            />
          </div>
        )}

        {/* Condition-adaptive Doctor Slot Boxes / Day Off Pillow Card */}
        <div className="flex flex-col gap-2.5">
          {isLembur ? (
            summary.slots.map((slot, sIdx) => (
              <DoctorSlotCard
                key={slot.slotId}
                testId={`lembur-slot-${sIdx + 1}`}
                doctorListTestId="doctor-stacked-rows"
                slotTitle={sIdx === 0 ? 'Slot 1 (Pagi)' : 'Slot 2 (Lembur)'}
                slotIconKind={sIdx === 0 ? 'pagi' : 'lembur'}
                slotTime={`${slot.effectiveTime} WIB`}
                doctors={slot.doctors}
                theme={theme}
              />
            ))
          ) : isWorking && primarySlot ? (
            <DoctorSlotCard
              doctorListTestId={
                primarySlot.doctors.length === 1
                  ? 'doctor-hero-single'
                  : 'doctor-stacked-rows'
              }
              slotTitle={primarySlot.period === 'PAGI' ? 'Slot Pagi' : 'Slot Sore'}
              slotIconKind={primarySlot.period === 'PAGI' ? 'pagi' : 'sore'}
              slotTime={`${primarySlot.effectiveTime} WIB`}
              doctors={primarySlot.doctors}
              theme={theme}
              heroSingle={primarySlot.doctors.length === 1}
            />
          ) : (
            <div
              data-testid="dayoff-card"
              className="rounded-[18px] overflow-hidden"
              style={{
                backgroundColor: theme.slotBg,
                border: `1.5px solid ${theme.slotBorder}`,
                boxShadow: '0 4px 12px rgba(45, 147, 108, 0.08)',
              }}
            >
              <div
                className="px-3.5 py-2 flex items-center justify-between text-[13px] font-extrabold"
                style={{ backgroundColor: theme.slotHead, color: theme.textPrimary }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <ShiftIcon kind="cuti" size={18} />
                  <span>Hari Istirahat</span>
                </span>
                <span className="font-display font-bold text-[12.5px] opacity-90">
                  Full Day
                </span>
              </div>
              <div className="p-3.5 flex items-center gap-3">
                <img
                  src="/assets/kawaii/dayoff-pillow.webp"
                  alt="Bantal Istirahat Hari Libur"
                  className="w-14 h-14 object-contain shrink-0 drop-shadow-[0_6px_10px_rgba(45,147,108,0.18)]"
                />
                <div className="min-w-0">
                  <div
                    className="font-display font-extrabold text-[15px]"
                    style={{ color: theme.textPrimary }}
                  >
                    {summary.status === 'CUTI_LP'
                      ? `${selectedNurse} Sedang Cuti / LP`
                      : `${selectedNurse} Libur / Off`}
                  </div>
                  <p className="text-xs font-medium mt-0.5 leading-snug" style={{ color: theme.textMuted }}>
                    {summary.leaveEntry
                      ? `Keterangan: "${summary.leaveEntry.rawText}" — peluk bantal stroberi & recharge energi!`
                      : summary.isSunday
                      ? 'Waktunya rebahan nyenyak tanpa alarm & jajan stroberi!'
                      : 'Tidak ada jadwal poli pada tanggal ini — selamat istirahat!'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Dashed Perforation Divider */}
        <div
          aria-hidden="true"
          className="my-3.5 border-t-2 border-dashed"
          style={{ borderColor: theme.slotBorder }}
        />

        {/* Read-Only Info Tugas Pills (Strictly NO Checklist / NO Checkbox) */}
        <div data-testid="info-tugas-section">
          <div
            className="flex items-center justify-between text-xs font-extrabold mb-2"
            style={{ color: theme.textMuted }}
          >
            <span>Info Tugas</span>
            <span>
              {infoTaskPills.length > 0 ? `${infoTaskPills.length} catatan` : 'Poli reguler'}
            </span>
          </div>

          {infoTaskPills.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {infoTaskPills.map((item) => (
                <motion.span
                  key={item.key}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.93 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-bold select-none"
                  style={{
                    backgroundColor: theme.pillSoftBg,
                    color: theme.textPrimary,
                    border: '1px solid rgba(255, 255, 255, 0.9)',
                    boxShadow: 'inset 0 1px 2px rgba(255, 255, 255, 0.9), 0 3px 8px rgba(244, 114, 182, 0.1)',
                  }}
                >
                  <img
                    src="/assets/kawaii/strawberry-glossy.webp"
                    alt=""
                    aria-hidden="true"
                    className="w-3.5 h-3.5 object-contain shrink-0"
                  />
                  <span>{item.label}</span>
                  {item.tag && (
                    <span
                      className="rounded-full px-1.5 py-0.5 text-[9.5px] font-extrabold bg-white/90"
                      style={{ color: theme.accent }}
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

        {/* 1-Click Share CTA */}
        <motion.button
          type="button"
          onClick={handleShareOrCopy}
          whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 360, damping: 20 }}
          className="mt-3.5 w-full rounded-full py-2.5 px-4 flex items-center justify-center gap-2 text-[13px] font-extrabold text-white cursor-pointer"
          style={{
            background:
              copyStatus === 'copied'
                ? 'linear-gradient(180deg, #57B891 0%, #2D936C 100%)'
                : copyStatus === 'error'
                ? 'linear-gradient(180deg, #FB7185 0%, #E11D48 100%)'
                : theme.buttonGradient,
            border: '1.5px solid rgba(255, 255, 255, 0.72)',
            boxShadow:
              copyStatus === 'copied'
                ? 'inset 0 2px 4px rgba(255, 255, 255, 0.45), 0 8px 18px rgba(45, 147, 108, 0.24)'
                : copyStatus === 'error'
                ? 'inset 0 2px 4px rgba(255, 255, 255, 0.45), 0 8px 18px rgba(225, 29, 72, 0.24)'
                : `inset 0 2px 4px rgba(255, 255, 255, 0.45), 0 8px 18px ${theme.cardGlow}`,
          }}
        >
          {copyStatus === 'copied' ? (
            <>
              <Check className="w-4 h-4" />
              <span>Jadwal Disalin ke Clipboard!</span>
            </>
          ) : copyStatus === 'error' ? (
            <>
              <AlertCircle className="w-4 h-4" />
              <span>Gagal Menyalin Otomatis — Coba Lagi</span>
            </>
          ) : (
            <>
              <span>Bagikan Jadwal Hari Ini</span>
              <img
                src="/assets/kawaii/heart-glossy.webp"
                alt=""
                aria-hidden="true"
                className="w-[15px] h-[15px] object-contain"
              />
            </>
          )}
        </motion.button>
      </motion.article>
    </div>
  );
};
