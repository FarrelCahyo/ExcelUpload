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
  ribbon: string;
  buttonGradient: string;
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
    name: 'Peach-Pink Sunrise',
    statusLabel: 'Shift Pagi',
    mood: 'sunny',
    usagiAsset: '/assets/kawaii/usagi-sunny.webp',
    skyFrom: '#FFF3D6',
    skyTo: '#FFD9E4',
    canvasBg: '#FFF9F7',
    surfaceBg: '#FFFDFC',
    pillSoftBg: '#FFF0F3',
    pillSoftBorder: '#FFD4DF',
    accent: '#E85D75',
    highlight: '#F06A82',
    ribbon: '#FF9EB5',
    buttonGradient: 'linear-gradient(135deg, #FF9EB5 0%, #E85D75 100%)',
    textPrimary: '#4E2332',
    textMuted: '#8B5063',
    borderCard: '#FFD5E0',
    dotColor: '#F59E0B',
    tonalShadow:
      '0 14px 32px -8px rgba(232, 93, 117, 0.16), 0 4px 12px -4px rgba(78, 35, 50, 0.05), inset 0 2px 4px rgba(255, 255, 255, 0.90)',
    buttonShadow:
      '0 8px 20px -4px rgba(232, 93, 117, 0.28), inset 0 1.5px 2px rgba(255, 255, 255, 0.45)',
    underBounceGlow: 'rgba(255, 158, 181, 0.34)',
  },
  twilight: {
    id: 'twilight',
    name: 'Cotton-Candy Pink-Lavender',
    statusLabel: 'Shift Sore',
    mood: 'moon',
    usagiAsset: '/assets/kawaii/usagi-moon.webp',
    skyFrom: '#F5E6FF',
    skyTo: '#FFDDF0',
    canvasBg: '#FCF8FF',
    surfaceBg: '#FFFDFC',
    pillSoftBg: '#F9EEFF',
    pillSoftBorder: '#EAD3FA',
    accent: '#9348D8',
    highlight: '#A855F7',
    ribbon: '#F48FB1',
    buttonGradient: 'linear-gradient(135deg, #F48FB1 0%, #9348D8 100%)',
    textPrimary: '#421D52',
    textMuted: '#784E8C',
    borderCard: '#EAD4FA',
    dotColor: '#A855F7',
    tonalShadow:
      '0 14px 32px -8px rgba(147, 72, 216, 0.15), 0 4px 12px -4px rgba(244, 143, 177, 0.16), inset 0 2px 4px rgba(255, 255, 255, 0.90)',
    buttonShadow:
      '0 8px 20px -4px rgba(147, 72, 216, 0.26), inset 0 1.5px 2px rgba(255, 255, 255, 0.45)',
    underBounceGlow: 'rgba(244, 143, 177, 0.34)',
  },
  strawberry: {
    id: 'strawberry',
    name: 'Strawberry Milk Glow',
    statusLabel: 'Lembur 2 Slot',
    mood: 'lembur',
    usagiAsset: '/assets/kawaii/usagi-lembur.webp',
    skyFrom: '#FFE0EC',
    skyTo: '#FFB8D2',
    canvasBg: '#FFF6F9',
    surfaceBg: '#FFFDFC',
    pillSoftBg: '#FFE7F0',
    pillSoftBorder: '#FBCFE8',
    accent: '#E11D48',
    highlight: '#FF4D79',
    ribbon: '#FF6B9D',
    buttonGradient: 'linear-gradient(135deg, #FF6B9D 0%, #E11D48 100%)',
    textPrimary: '#4A1525',
    textMuted: '#8A4B5C',
    borderCard: '#FBC2D7',
    dotColor: '#FF4D79',
    tonalShadow:
      '0 14px 34px -8px rgba(225, 29, 72, 0.20), 0 4px 12px -4px rgba(74, 21, 37, 0.06), inset 0 2px 4px rgba(255, 255, 255, 0.90)',
    buttonShadow:
      '0 8px 22px -4px rgba(225, 29, 72, 0.30), inset 0 1.5px 2px rgba(255, 255, 255, 0.45)',
    underBounceGlow: 'rgba(255, 107, 157, 0.36)',
  },
  matcha: {
    id: 'matcha',
    name: 'Strawberry-Matcha Cream',
    statusLabel: 'Cuti / LP',
    mood: 'sleepy',
    usagiAsset: '/assets/kawaii/usagi-sleepy.webp',
    skyFrom: '#E6FAF0',
    skyTo: '#FFE6F0',
    canvasBg: '#F8FDFB',
    surfaceBg: '#FFFDFC',
    pillSoftBg: '#EDFBF4',
    pillSoftBorder: '#C7EFE0',
    accent: '#2D936C',
    highlight: '#34A87B',
    ribbon: '#FFA8C5',
    buttonGradient: 'linear-gradient(135deg, #FFA8C5 0%, #2D936C 100%)',
    textPrimary: '#234237',
    textMuted: '#4E7466',
    borderCard: '#F8D4E2',
    dotColor: '#34D399',
    tonalShadow:
      '0 14px 32px -8px rgba(45, 147, 108, 0.14), 0 4px 12px -4px rgba(255, 168, 197, 0.18), inset 0 2px 4px rgba(255, 255, 255, 0.90)',
    buttonShadow:
      '0 8px 20px -4px rgba(45, 147, 108, 0.24), inset 0 1.5px 2px rgba(255, 255, 255, 0.45)',
    underBounceGlow: 'rgba(255, 168, 197, 0.36)',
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
