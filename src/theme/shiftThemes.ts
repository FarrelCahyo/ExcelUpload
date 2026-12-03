import { DailyStatus } from '../types/schedule';

export type UsagiMood = 'sunny' | 'moon' | 'lembur' | 'sleepy';

export interface ShiftThemeToken {
  id: 'buttercream' | 'twilight' | 'strawberry' | 'matcha';
  name: string;
  statusLabel: string;
  mood: UsagiMood;
  usagiAsset: string;
  skyFrom: string;
  skyTo: string;
  canvasBg: string;
  surfaceBg: string;
  pillSoftBg: string;
  pillSoftBorder: string;
  accent: string;
  highlight: string;
  textPrimary: string;
  textMuted: string;
  borderCard: string;
  dotColor: string;
  tonalShadow: string;
  buttonShadow: string;
  underBounceGlow: string;
}

export const SHIFT_THEMES: Record<ShiftThemeToken['id'], ShiftThemeToken> = {
  buttercream: {
    id: 'buttercream',
    name: 'Buttercream Sunrise',
    statusLabel: 'Shift Pagi',
    mood: 'sunny',
    usagiAsset: '/assets/kawaii/usagi-sunny.webp',
    skyFrom: '#FFF8DC',
    skyTo: '#FFE9B8',
    canvasBg: '#FFFBF2',
    surfaceBg: '#FFFDF9',
    pillSoftBg: '#FEF3C7',
    pillSoftBorder: '#FDE68A',
    accent: '#D97706',
    highlight: '#F59E0B',
    textPrimary: '#4A2511',
    textMuted: '#8C583A',
    borderCard: '#FDE68A',
    dotColor: '#F59E0B',
    tonalShadow:
      '0 14px 32px -8px rgba(245, 158, 11, 0.16), 0 4px 12px -4px rgba(74, 37, 17, 0.05), inset 0 2px 4px rgba(255, 255, 255, 0.85)',
    buttonShadow: '0 8px 20px -4px rgba(217, 119, 6, 0.28), inset 0 1px 1px rgba(255, 255, 255, 0.45)',
    underBounceGlow: 'rgba(251, 191, 36, 0.22)',
  },
  twilight: {
    id: 'twilight',
    name: 'Cotton-Candy Twilight',
    statusLabel: 'Shift Sore',
    mood: 'moon',
    usagiAsset: '/assets/kawaii/usagi-moon.webp',
    skyFrom: '#F3E8FF',
    skyTo: '#DDD6FE',
    canvasBg: '#FAF7FF',
    surfaceBg: '#FFFFFF',
    pillSoftBg: '#F3E8FF',
    pillSoftBorder: '#DDD6FE',
    accent: '#7E22CE',
    highlight: '#9333EA',
    textPrimary: '#3B1754',
    textMuted: '#6D458B',
    borderCard: '#DDD6FE',
    dotColor: '#A855F7',
    tonalShadow:
      '0 14px 32px -8px rgba(147, 51, 234, 0.16), 0 4px 12px -4px rgba(59, 23, 84, 0.05), inset 0 2px 4px rgba(255, 255, 255, 0.85)',
    buttonShadow: '0 8px 20px -4px rgba(126, 34, 206, 0.28), inset 0 1px 1px rgba(255, 255, 255, 0.45)',
    underBounceGlow: 'rgba(168, 85, 247, 0.22)',
  },
  strawberry: {
    id: 'strawberry',
    name: 'Strawberry Energy',
    statusLabel: 'Lembur 2 Slot',
    mood: 'lembur',
    usagiAsset: '/assets/kawaii/usagi-lembur.webp',
    skyFrom: '#FFE4EE',
    skyTo: '#FFC2D9',
    canvasBg: '#FFF8FA',
    surfaceBg: '#FFFFFF',
    pillSoftBg: '#FFE4EE',
    pillSoftBorder: '#FBCFE8',
    accent: '#E11D48',
    highlight: '#FF4D79',
    textPrimary: '#4A1525',
    textMuted: '#8A4B5C',
    borderCard: '#FBCFE8',
    dotColor: '#FF4D79',
    tonalShadow:
      '0 14px 34px -8px rgba(255, 77, 121, 0.20), 0 4px 12px -4px rgba(74, 21, 37, 0.06), inset 0 2px 4px rgba(255, 255, 255, 0.85)',
    buttonShadow: '0 8px 22px -4px rgba(225, 29, 72, 0.30), inset 0 1px 1px rgba(255, 255, 255, 0.45)',
    underBounceGlow: 'rgba(255, 77, 121, 0.24)',
  },
  matcha: {
    id: 'matcha',
    name: 'Matcha Cloud Cozy',
    statusLabel: 'Cuti / LP',
    mood: 'sleepy',
    usagiAsset: '/assets/kawaii/usagi-sleepy.webp',
    skyFrom: '#ECFDF5',
    skyTo: '#CCFBF1',
    canvasBg: '#F6FDF9',
    surfaceBg: '#FFFFFF',
    pillSoftBg: '#DCFCE7',
    pillSoftBorder: '#A7F3D0',
    accent: '#15803D',
    highlight: '#10B981',
    textPrimary: '#143D2B',
    textMuted: '#3B6E57',
    borderCard: '#A7F3D0',
    dotColor: '#34D399',
    tonalShadow:
      '0 14px 32px -8px rgba(16, 185, 129, 0.15), 0 4px 12px -4px rgba(20, 61, 43, 0.05), inset 0 2px 4px rgba(255, 255, 255, 0.85)',
    buttonShadow: '0 8px 20px -4px rgba(21, 128, 61, 0.26), inset 0 1px 1px rgba(255, 255, 255, 0.45)',
    underBounceGlow: 'rgba(52, 211, 153, 0.22)',
  },
};

export function getShiftTheme(status: DailyStatus): ShiftThemeToken {
  switch (status) {
    case 'REGULER_PAGI':
      return SHIFT_THEMES.buttercream;
    case 'REGULER_SORE':
      return SHIFT_THEMES.twilight;
    case 'LEMBUR_2_SLOT':
      return SHIFT_THEMES.strawberry;
    case 'CUTI_LP':
    case 'LIBUR_OFF':
    default:
      return SHIFT_THEMES.matcha;
  }
}

export function getStatusDotColor(status: DailyStatus): string {
  return getShiftTheme(status).dotColor;
}
