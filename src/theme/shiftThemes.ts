import { DailyStatus } from '../types/schedule';

export type UsagiMood = 'sunny' | 'moon' | 'lembur' | 'sleepy';

export interface ShiftThemeToken {
  id: 'buttercream' | 'twilight' | 'strawberry' | 'matcha';
  name: string;
  statusLabel: string;
  mood: UsagiMood;
  usagiAsset: string;
  shiftIconAsset: string;
  skyFrom: string;
  skyTo: string;
  canvasBg: string;
  surfaceBg: string;
  pillSoftBg: string;
  pillSoftBorder: string;
  pillPlushBg: string;
  slotHead: string;
  slotBg: string;
  slotBorder: string;
  accent: string;
  highlight: string;
  ribbon: string;
  buttonGradient: string;
  textPrimary: string;
  textMuted: string;
  borderCard: string;
  cardGlow: string;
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
    shiftIconAsset: '/assets/kawaii/shift-pagi.webp',
    skyFrom: '#FFF3D6',
    skyTo: '#FFD9E4',
    canvasBg: '#FFF9F7',
    surfaceBg: '#FFFFFF',
    pillSoftBg: '#FFE8EC',
    pillSoftBorder: '#FFD6CA',
    pillPlushBg: 'linear-gradient(180deg, #FFFDF9 0%, #FFEFE8 100%)',
    slotHead: '#FFE2D9',
    slotBg: '#FFFCFA',
    slotBorder: '#FFD6CA',
    accent: '#E85D75',
    highlight: '#E85D75',
    ribbon: '#FF9EB5',
    buttonGradient: 'linear-gradient(180deg, #FF8BA0 0%, #E85D75 100%)',
    textPrimary: '#4E2332',
    textMuted: '#8E5A68',
    borderCard: '#FFD6CA',
    cardGlow: 'rgba(232, 93, 117, 0.18)',
    dotColor: '#F59E0B',
    tonalShadow:
      'inset 0 4px 12px rgba(255, 255, 255, 1), inset 0 -5px 12px rgba(255, 198, 186, 0.22), 0 14px 30px rgba(232, 93, 117, 0.18)',
    buttonShadow:
      'inset 0 2px 4px rgba(255, 255, 255, 0.45), 0 8px 18px rgba(232, 93, 117, 0.24)',
    underBounceGlow: 'rgba(255, 158, 181, 0.34)',
  },
  twilight: {
    id: 'twilight',
    name: 'Cotton-Candy Pink-Lavender',
    statusLabel: 'Shift Sore',
    mood: 'moon',
    usagiAsset: '/assets/kawaii/usagi-moon.webp',
    shiftIconAsset: '/assets/kawaii/shift-sore.webp',
    skyFrom: '#F3E4FF',
    skyTo: '#FFDDF0',
    canvasBg: '#FCF8FF',
    surfaceBg: '#FFFFFF',
    pillSoftBg: '#F3E8FF',
    pillSoftBorder: '#E3CBFF',
    pillPlushBg: 'linear-gradient(180deg, #FFFFFF 0%, #F5ECFF 100%)',
    slotHead: '#EAD8FF',
    slotBg: '#FDFBFF',
    slotBorder: '#E3CBFF',
    accent: '#9348D8',
    highlight: '#A855F7',
    ribbon: '#F48FB1',
    buttonGradient: 'linear-gradient(180deg, #B575F2 0%, #9348D8 100%)',
    textPrimary: '#421D52',
    textMuted: '#7B548E',
    borderCard: '#E3CBFF',
    cardGlow: 'rgba(147, 72, 216, 0.18)',
    dotColor: '#A855F7',
    tonalShadow:
      'inset 0 4px 12px rgba(255, 255, 255, 1), inset 0 -5px 12px rgba(227, 203, 255, 0.28), 0 14px 30px rgba(147, 72, 216, 0.18)',
    buttonShadow:
      'inset 0 2px 4px rgba(255, 255, 255, 0.45), 0 8px 18px rgba(147, 72, 216, 0.24)',
    underBounceGlow: 'rgba(244, 143, 177, 0.34)',
  },
  strawberry: {
    id: 'strawberry',
    name: 'Strawberry Milk Glow',
    statusLabel: 'Lembur 2 Slot',
    mood: 'lembur',
    usagiAsset: '/assets/kawaii/usagi-lembur.webp',
    shiftIconAsset: '/assets/kawaii/shift-lembur.webp',
    skyFrom: '#FFE0EC',
    skyTo: '#FFB8D2',
    canvasBg: '#FFF5F8',
    surfaceBg: '#FFFFFF',
    pillSoftBg: '#FFE4EE',
    pillSoftBorder: '#FFD0DF',
    pillPlushBg: 'linear-gradient(180deg, #FFFDFC 0%, #FFEAF1 100%)',
    slotHead: '#FFD6E2',
    slotBg: '#FFF9FB',
    slotBorder: '#FFD0DF',
    accent: '#FF4D79',
    highlight: '#FF4677',
    ribbon: '#FF6B9D',
    buttonGradient: 'linear-gradient(180deg, #FF759F 0%, #FF4677 100%)',
    textPrimary: '#4A1525',
    textMuted: '#8E5266',
    borderCard: '#FFD0DF',
    cardGlow: 'rgba(244, 114, 182, 0.24)',
    dotColor: '#FF4677',
    tonalShadow:
      'inset 0 4px 12px rgba(255, 255, 255, 1), inset 0 -5px 12px rgba(255, 182, 210, 0.24), 0 14px 30px rgba(244, 114, 182, 0.24)',
    buttonShadow:
      'inset 0 2px 4px rgba(255, 255, 255, 0.45), 0 8px 18px rgba(244, 114, 182, 0.28)',
    underBounceGlow: 'rgba(255, 107, 157, 0.36)',
  },
  matcha: {
    id: 'matcha',
    name: 'Strawberry-Matcha Cream',
    statusLabel: 'Cuti / LP',
    mood: 'sleepy',
    usagiAsset: '/assets/kawaii/usagi-sleepy.webp',
    shiftIconAsset: '/assets/kawaii/shift-cuti.webp',
    skyFrom: '#E6FAF0',
    skyTo: '#FFE6F0',
    canvasBg: '#F8FDFB',
    surfaceBg: '#FFFFFF',
    pillSoftBg: '#E3F7ED',
    pillSoftBorder: '#C5EBD8',
    pillPlushBg: 'linear-gradient(180deg, #FFFFFF 0%, #ECF9F2 100%)',
    slotHead: '#D5F3E3',
    slotBg: '#FBFFFD',
    slotBorder: '#C5EBD8',
    accent: '#2D936C',
    highlight: '#34A87B',
    ribbon: '#FFA8C5',
    buttonGradient: 'linear-gradient(180deg, #57B891 0%, #2D936C 100%)',
    textPrimary: '#234237',
    textMuted: '#547A6C',
    borderCard: '#C5EBD8',
    cardGlow: 'rgba(45, 147, 108, 0.16)',
    dotColor: '#34D399',
    tonalShadow:
      'inset 0 4px 12px rgba(255, 255, 255, 1), inset 0 -5px 12px rgba(197, 235, 216, 0.28), 0 14px 30px rgba(45, 147, 108, 0.16)',
    buttonShadow:
      'inset 0 2px 4px rgba(255, 255, 255, 0.45), 0 8px 18px rgba(45, 147, 108, 0.24)',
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
