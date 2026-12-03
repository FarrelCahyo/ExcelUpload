import React from 'react';

interface CoquetteRibbonBowProps {
  ribbonColor?: string;
  accentColor?: string;
  size?: number;
  className?: string;
}

export const CoquetteRibbonBow: React.FC<CoquetteRibbonBowProps> = ({
  ribbonColor = '#FF9EB5',
  accentColor = '#E85D75',
  size = 42,
  className = '',
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.62)}
    viewBox="0 0 44 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`select-none shrink-0 pointer-events-none ${className}`}
    aria-hidden="true"
  >
    <path
      d="M19 15L12 25L16.5 23.5L18.5 26.5L21 16"
      fill={ribbonColor}
      stroke={accentColor}
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path
      d="M25 15L32 25L27.5 23.5L25.5 26.5L23 16"
      fill={ribbonColor}
      stroke={accentColor}
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path
      d="M20 12C13 4 4 5 4 12C4 18.5 13 19.5 20 14Z"
      fill={ribbonColor}
      stroke={accentColor}
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path
      d="M24 12C31 4 40 5 40 12C40 18.5 31 19.5 24 14Z"
      fill={ribbonColor}
      stroke={accentColor}
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path d="M9.5 11.5C12.5 10 15.5 10.6 18 12" stroke="#FFFDFC" strokeWidth="1.4" strokeLinecap="round" opacity="0.85" />
    <path d="M34.5 11.5C31.5 10 28.5 10.6 26 12" stroke="#FFFDFC" strokeWidth="1.4" strokeLinecap="round" opacity="0.85" />
    <circle cx="22" cy="12.5" r="4" fill="#FFFDFC" stroke={accentColor} strokeWidth="1.5" />
    <circle cx="22" cy="12.5" r="1.7" fill={accentColor} />
  </svg>
);

interface ScallopedLaceTrimProps {
  fillColor?: string;
  strokeColor?: string;
  className?: string;
}

export const ScallopedLaceTrim: React.FC<ScallopedLaceTrimProps> = ({
  fillColor = '#FFFDFC',
  strokeColor = '#FFD5E0',
  className = '',
}) => (
  <svg
    viewBox="0 0 360 12"
    preserveAspectRatio="none"
    className={`w-full h-2.5 select-none pointer-events-none block ${className}`}
    aria-hidden="true"
  >
    <path
      d="M0 0 Q15 11 30 0 Q45 11 60 0 Q75 11 90 0 Q105 11 120 0 Q135 11 150 0 Q165 11 180 0 Q195 11 210 0 Q225 11 240 0 Q255 11 270 0 Q285 11 300 0 Q315 11 330 0 Q345 11 360 0 L360 12 L0 12 Z"
      fill={fillColor}
      opacity="0.72"
    />
    <path
      d="M0 1 Q15 11 30 1 Q45 11 60 1 Q75 11 90 1 Q105 11 120 1 Q135 11 150 1 Q165 11 180 1 Q195 11 210 1 Q225 11 240 1 Q255 11 270 1 Q285 11 300 1 Q315 11 330 1 Q345 11 360 1"
      fill="none"
      stroke={strokeColor}
      strokeWidth="1.3"
    />
  </svg>
);

export const MiniFloatingHeart: React.FC<{
  color?: string;
  size?: number;
  className?: string;
}> = ({ color = '#FF6B9D', size = 14, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`select-none shrink-0 pointer-events-none ${className}`}
    aria-hidden="true"
  >
    <path
      d="M8 14C8 14 2 10.1 2 5.6C2 3.6 3.5 2.2 5.3 2.2C6.4 2.2 7.4 2.8 8 3.7C8.6 2.8 9.6 2.2 10.7 2.2C12.5 2.2 14 3.6 14 5.6C14 10.1 8 14 8 14Z"
      fill={color}
    />
  </svg>
);

export const StethoscopeHeartBadge: React.FC<{
  bgColor?: string;
  borderColor?: string;
  heartColor?: string;
  strokeColor?: string;
  size?: number;
}> = ({
  bgColor = '#FFE7F0',
  borderColor = '#FBCFE8',
  heartColor = '#E85D75',
  strokeColor = '#4E2332',
  size = 24,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="select-none shrink-0"
    aria-hidden="true"
  >
    <rect x="1.5" y="1.5" width="21" height="21" rx="8" fill={bgColor} stroke={borderColor} strokeWidth="1.2" />
    <path
      d="M7.5 6.5V10C7.5 12.5 9.5 14.5 12 14.5C14.5 14.5 16.5 12.5 16.5 10V6.5"
      stroke={strokeColor}
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M12 14.5V16.8C12 18 13 19 14.2 19C15.4 19 16.5 18 16.5 16.8V15.5"
      stroke={strokeColor}
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <circle cx="16.5" cy="14.5" r="1.7" fill={heartColor} />
    <path
      d="M12 11.6C12 11.6 10 10.2 10 8.9C10 8.2 10.6 7.7 11.3 7.7C11.7 7.7 12 8 12 8.2C12 8 12.3 7.7 12.7 7.7C13.4 7.7 14 8.2 14 8.9C14 10.2 12 11.6 12 11.6Z"
      fill={heartColor}
    />
  </svg>
);
