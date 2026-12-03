import React from 'react';
import { CalendarDays, Stethoscope, Users, Upload, type LucideIcon } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { BerryTab } from '../../hooks/useScheduleStore';
import { ShiftThemeToken } from '../../theme/shiftThemes';

interface FloatingDockProps {
  activeTab: BerryTab;
  onSelectTab: (tab: BerryTab) => void;
  theme: ShiftThemeToken;
}

const DOCK_ITEMS: Array<{
  id: BerryTab;
  label: string;
  Icon: LucideIcon;
}> = [
  { id: 'HARI_INI', label: 'Hari Ini', Icon: CalendarDays },
  { id: 'CEK_DOKTER', label: 'Cek Dokter', Icon: Stethoscope },
  { id: 'INTIP_PERAWAT', label: 'Intip Perawat', Icon: Users },
  { id: 'UPLOAD_PIC', label: 'Upload & PIC', Icon: Upload },
];

export const FloatingDock: React.FC<FloatingDockProps> = ({
  activeTab,
  onSelectTab,
  theme,
}) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <nav
      aria-label="Navigasi Utama Sheyla"
      className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-md rounded-[26px] px-2 py-1.5 bg-white/80 backdrop-blur-lg shadow-frosted-dock"
      style={{
        border: `1.5px solid ${theme.borderCard}`,
      }}
    >
      <div className="grid grid-cols-4 gap-1">
        {DOCK_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <motion.button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
              aria-current={isActive ? 'page' : undefined}
              className="relative rounded-[18px] py-1.5 px-1 flex flex-col items-center justify-center cursor-pointer transition-colors"
              style={{
                color: isActive ? '#FFFFFF' : theme.textMuted,
              }}
            >
              {isActive && (
                <motion.span
                  layoutId="activeDockPill"
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 360, damping: 28 }
                  }
                  className="absolute inset-0 rounded-[18px]"
                  style={{
                    background: theme.buttonGradient,
                    boxShadow: theme.buttonShadow,
                  }}
                />
              )}
              <span
                className="relative z-10 w-6 h-6 rounded-full flex items-center justify-center"
                style={{
                  backgroundColor: isActive ? 'rgba(255, 255, 255, 0.22)' : theme.pillSoftBg,
                }}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
              </span>
              <span className="relative z-10 font-display font-bold text-[10px] mt-0.5 truncate max-w-full">
                {label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
};
