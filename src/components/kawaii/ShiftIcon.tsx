import React from 'react';
import { DailyStatus } from '../../types/schedule';

export type ShiftIconKind = 'pagi' | 'sore' | 'lembur' | 'cuti';

export const SHIFT_ICON_ASSETS: Record<ShiftIconKind, string> = {
  pagi: '/assets/kawaii/shift-pagi.webp',
  sore: '/assets/kawaii/shift-sore.webp',
  lembur: '/assets/kawaii/shift-lembur.webp',
  cuti: '/assets/kawaii/shift-cuti.webp',
};

export function getShiftIconKind(status: DailyStatus): ShiftIconKind {
  switch (status) {
    case 'REGULER_PAGI':
      return 'pagi';
    case 'REGULER_SORE':
      return 'sore';
    case 'LEMBUR_2_SLOT':
      return 'lembur';
    case 'CUTI_LP':
    case 'LIBUR_OFF':
    default:
      return 'cuti';
  }
}

export function getShiftIconAsset(status: DailyStatus): string {
  return SHIFT_ICON_ASSETS[getShiftIconKind(status)];
}

interface ShiftIconProps {
  kind: ShiftIconKind;
  size?: number;
  className?: string;
}

export const ShiftIcon: React.FC<ShiftIconProps> = ({
  kind,
  size = 18,
  className = '',
}) => (
  <img
    src={SHIFT_ICON_ASSETS[kind]}
    alt=""
    aria-hidden="true"
    width={size}
    height={size}
    className={`object-contain shrink-0 pointer-events-none select-none ${className}`}
    style={{ width: size, height: size }}
  />
);
