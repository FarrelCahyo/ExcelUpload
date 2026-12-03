import React from 'react';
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
  asset: string;
}> = [
  { id: 'HARI_INI', label: 'Hari Ini', asset: '/assets/kawaii/dock-calendar.webp' },
  { id: 'CEK_DOKTER', label: 'Cek Dokter', asset: '/assets/kawaii/dock-stethoscope.webp' },
  { id: 'INTIP_PERAWAT', label: 'Intip Perawat', asset: '/assets/kawaii/dock-nurses.webp' },
  { id: 'UPLOAD_PIC', label: 'Upload & PIC', asset: '/assets/kawaii/dock-upload.webp' },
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
      className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-md rounded-full p-1.5 bg-[#FFF5F9]/86 backdrop-blur-[18px] shadow-frosted-dock"
      style={{
        border: '1.5px solid rgba(255, 255, 255, 0.95)',
      }}
    >
      <div className="grid grid-cols-4 gap-1 items-center">
        {DOCK_ITEMS.map(({ id, label, asset }) => {
          const isActive = activeTab === id;
          return (
            <motion.button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.93 }}
              aria-current={isActive ? 'page' : undefined}
              className="relative rounded-full py-1.5 px-1 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors"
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
                  className="absolute -inset-y-0.5 inset-x-0 rounded-full"
                  style={{
                    background: theme.buttonGradient,
                    border: '1.5px solid rgba(255, 255, 255, 0.8)',
                    boxShadow: `inset 0 2px 5px rgba(255, 255, 255, 0.55), 0 6px 16px ${theme.cardGlow}`,
                  }}
                />
              )}
              <img
                src={asset}
                alt=""
                aria-hidden="true"
                width={26}
                height={26}
                className="relative z-10 w-[26px] h-[26px] object-contain shrink-0 pointer-events-none"
                style={{
                  filter: isActive
                    ? 'drop-shadow(0 3px 5px rgba(74, 21, 37, 0.20))'
                    : 'drop-shadow(0 3px 5px rgba(74, 21, 37, 0.14))',
                }}
              />
              <span className="relative z-10 font-display font-bold text-[10px] leading-tight truncate max-w-full">
                {label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
};
