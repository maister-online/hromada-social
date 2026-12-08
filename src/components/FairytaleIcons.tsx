import React from 'react';

interface IconProps {
  className?: string;
}

export const IconOakLeaf: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M12 21V13M12 13C8 13 5 10.5 6 8C4.5 7 5 4.5 7.5 4.5C8 2.5 11 2 12 4C13 2 16 2.5 16.5 4.5C19 4.5 19.5 7 18 8C19 10.5 16 13 12 13Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconFishingRod: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M4 20L17 4C18.5 2.5 20.5 3.5 20 6L19 13"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="8" cy="15" r="2.2" stroke="currentColor" strokeWidth="1.6" />
    <path d="M19 16.5C19 18.2 17.8 19.5 16.5 19.5C15.2 19.5 14.5 18.2 14.5 16.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const IconReel: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <circle cx="12" cy="12" r="6.5" stroke="currentColor" strokeWidth="1.75" />
    <circle cx="12" cy="12" r="2.2" stroke="currentColor" strokeWidth="1.6" />
    <path d="M12 5.5V3M17 17L20 19.5M7 17L4 19" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
  </svg>
);

export const IconLineSpool: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <ellipse cx="12" cy="6" rx="6" ry="2.2" stroke="currentColor" strokeWidth="1.6" />
    <ellipse cx="12" cy="18" rx="6" ry="2.2" stroke="currentColor" strokeWidth="1.6" />
    <path d="M7.5 7.5V16.5M16.5 7.5V16.5M7.5 11H16.5M7.5 14H16.5" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

export const IconHook: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <circle cx="14" cy="5" r="2" stroke="currentColor" strokeWidth="1.6" />
    <path d="M14 7V15C14 17.8 11.8 20 9 20C6.2 20 4.5 17.8 5.2 14.8L7.5 16.2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconBobber: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path d="M12 3V7M12 17V21" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    <ellipse cx="12" cy="12" rx="4" ry="5" stroke="currentColor" strokeWidth="1.75" />
    <path d="M8.2 12H15.8" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

export const IconLure: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path d="M5 10C8 6.5 15 6.5 19 10C15 13.5 8 13.5 5 10Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
    <circle cx="15" cy="10" r="1" fill="currentColor" />
    <path d="M10 13V17.5C10 19 12 19.5 13 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const IconBaitWorm: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M5 17C5 14 8 14 9 11.5C10 9 7.5 7 9.5 5C11.5 3.5 14.5 5.5 14 8C13.5 10.5 17 11 18 14C19 17 15.5 19.5 13 18"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
    />
  </svg>
);

export const IconGroundbait: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path d="M7 9L9 4H15L17 9L19 19H5L7 9Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
    <path d="M8 9H16" stroke="currentColor" strokeWidth="1.5" />
    <circle cx="11" cy="14" r="1" fill="currentColor" />
    <circle cx="13.5" cy="15.5" r="1" fill="currentColor" />
  </svg>
);

export const IconDetector: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path d="M6 5L14 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M4 6L8 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <ellipse cx="15.5" cy="17" rx="5.5" ry="2.5" stroke="currentColor" strokeWidth="1.75" />
    <path d="M12 17H19" stroke="currentColor" strokeWidth="1.4" />
  </svg>
);

export const IconCoil: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.75" />
    <circle cx="12" cy="12" r="3.5" stroke="currentColor" strokeWidth="1.6" />
    <path d="M12 4V8.5M12 15.5V20" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

export const IconBackpack: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path d="M6 10C6 6.8 8.5 5 12 5C15.5 5 18 6.8 18 10V19C18 20.1 17.1 21 16 21H8C6.9 21 6 20.1 6 19V10Z" stroke="currentColor" strokeWidth="1.75" />
    <path d="M9.5 5V3.5C9.5 2.7 10.2 2 11 2H13C13.8 2 14.5 2.7 14.5 3.5V5" stroke="currentColor" strokeWidth="1.6" />
    <rect x="8.5" y="13" width="7" height="5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

export const IconRelicCoin: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.75" />
    <circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 2" />
    <path d="M12 9V15M10 11H14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const IconFish: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M4 12C6.5 8 11.5 7 16 10L20 7.5V16.5L16 14C11.5 17 6.5 16 4 12Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <circle cx="8" cy="11.5" r="1" fill="currentColor" />
  </svg>
);

export const IconTrophy: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path d="M7 4H17V10C17 12.8 14.8 15 12 15C9.2 15 7 12.8 7 10V4Z" stroke="currentColor" strokeWidth="1.75" />
    <path d="M7 6H4.5C4.5 9 5.5 10.5 7 10.5M17 6H19.5C19.5 9 18.5 10.5 17 10.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M12 15V19M8.5 20H15.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
  </svg>
);

export const IconPouch: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path d="M9 4L10.5 7H13.5L15 4M7 12C7 9 9.5 7.5 12 7.5C14.5 7.5 17 9 17 12C18.5 14.5 18 19 12 19C6 19 5.5 14.5 7 12Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
  </svg>
);

export const IconScroll: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path d="M7 4H18C19.1 4 20 4.9 20 6V8H17V18C17 19.1 16.1 20 15 20H6C4.9 20 4 19.1 4 18V16H7V4Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    <path d="M10 9H14M10 12.5H14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const IconSonar: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path d="M5 17C8.5 17 11.5 14 14 14C16.5 14 17.5 16 19 16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M8 7C10.5 5 13.5 5 16 7M10 10C11.2 9 12.8 9 14 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" />
  </svg>
);

export const IconQuillChat: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path d="M20 4C14 4.5 9 8.5 7 14L4 20L10 17C15.5 15 19.5 10 20 4Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
    <path d="M10 14L15 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const IconDiceClub: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <rect x="4" y="4" width="16" height="16" rx="3.5" stroke="currentColor" strokeWidth="1.75" />
    <circle cx="9" cy="9" r="1.25" fill="currentColor" />
    <circle cx="15" cy="9" r="1.25" fill="currentColor" />
    <circle cx="12" cy="12" r="1.25" fill="currentColor" />
    <circle cx="9" cy="15" r="1.25" fill="currentColor" />
    <circle cx="15" cy="15" r="1.25" fill="currentColor" />
  </svg>
);

export const IconShopStall: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path d="M4 9L5.5 4H18.5L20 9M4 9C4 10.5 5.5 11.5 7 11.5C8.5 11.5 9.5 10.5 9.5 9C9.5 10.5 10.5 11.5 12 11.5C13.5 11.5 14.5 10.5 14.5 9C14.5 10.5 15.5 11.5 17 11.5C18.5 11.5 20 10.5 20 9" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M6 12V20H18V12" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
  </svg>
);

export const IconShieldAdmin: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path d="M12 3L19 6V12C19 16.5 15.8 19.8 12 21C8.2 19.8 5 16.5 5 12V6L12 3Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
    <path d="M9.5 12L11.2 13.8L14.8 9.8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
