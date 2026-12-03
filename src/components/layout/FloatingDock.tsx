import React from 'react';
import { CalendarDays, Stethoscope, Users, Upload } from 'lucide-react';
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
  Icon: React.ComponentType<{ className?: string }>;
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
      className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-md rounded-[24px] px-1.5 py-1.5 bg-white/75 backdrop-blur-lg border border-white/90 shadow-frosted-dock"
    >
      <div className="grid grid-cols-4 gap-1">
        {DOCK_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className="relative rounded-[18px] py-2 px-1 flex flex-col items-center justify-center cursor-pointer transition-colors"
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
                    backgroundColor: theme.accent,
                    boxShadow: theme.buttonShadow,
                  }}
                />
              )}
              <Icon className="relative z-10 w-4 h-4 shrink-0" />
              <span className="relative z-10 font-display font-bold text-[10px] mt-0.5 truncate max-w-full">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
