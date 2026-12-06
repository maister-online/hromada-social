import React from 'react';
import { RANK_SHORT } from '../shared/durakEngine';
import type { Card, Rank, Suit } from '../shared/types';

interface SuitIconProps {
  suit: Suit;
  className?: string;
}

export function SuitIcon({ suit, className = 'w-4 h-4' }: SuitIconProps) {
  switch (suit) {
    case 'spades':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2C9.2 6.2 4 10.1 4 14.3c0 2.7 2.1 4.7 4.6 4.7 1.3 0 2.4-.5 3.1-1.4-.2 1.6-.9 3.1-2.2 4.4h5c-1.3-1.3-2-2.8-2.2-4.4.7.9 1.8 1.4 3.1 1.4 2.5 0 4.6-2 4.6-4.7C20 10.1 14.8 6.2 12 2z" />
        </svg>
      );
    case 'hearts':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      );
    case 'diamonds':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2L4.5 12 12 22l7.5-10L12 2z" />
        </svg>
      );
    case 'clubs':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2.5a4.2 4.2 0 0 0-4.2 4.2c0 1.4.7 2.6 1.7 3.4-.5-.2-1.1-.3-1.7-.3a4.3 4.3 0 0 0-4.3 4.3 4.3 4.3 0 0 0 4.3 4.3c1.5 0 2.8-.8 3.6-1.9-.2 1.8-.9 3.5-2.1 4.8h5.4c-1.2-1.3-1.9-3-2.1-4.8.8 1.1 2.1 1.9 3.6 1.9a4.3 4.3 0 0 0 4.3-4.3 4.3 4.3 0 0 0-4.3-4.3c-.6 0-1.2.1-1.7.3 1-.8 1.7-2 1.7-3.4A4.2 4.2 0 0 0 12 2.5z" />
        </svg>
      );
  }
}

export function isRedSuit(suit: Suit): boolean {
  return suit === 'hearts' || suit === 'diamonds';
}

// Classic card pip coordinates (percent x, y, and whether inverted)
const PIP_LAYOUTS: Record<6 | 7 | 8 | 9 | 10, Array<[number, number, boolean?]>> = {
  6: [
    [28, 20],
    [72, 20],
    [28, 50],
    [72, 50],
    [28, 80, true],
    [72, 80, true],
  ],
  7: [
    [28, 20],
    [72, 20],
    [50, 35],
    [28, 50],
    [72, 50],
    [28, 80, true],
    [72, 80, true],
  ],
  8: [
    [28, 20],
    [72, 20],
    [50, 35],
    [28, 50],
    [72, 50],
    [50, 65, true],
    [28, 80, true],
    [72, 80, true],
  ],
  9: [
    [28, 17],
    [72, 17],
    [28, 39],
    [72, 39],
    [50, 50],
    [28, 61, true],
    [72, 61, true],
    [28, 83, true],
    [72, 83, true],
  ],
  10: [
    [28, 17],
    [72, 17],
    [50, 28],
    [28, 39],
    [72, 39],
    [28, 61, true],
    [72, 61, true],
    [50, 72, true],
    [28, 83, true],
    [72, 83, true],
  ],
};

function NumberPipGrid({ rank, suit }: { rank: 6 | 7 | 8 | 9 | 10; suit: Suit }) {
  const pips = PIP_LAYOUTS[rank];
  return (
    <div className="relative h-full w-full">
      {pips.map(([x, y, inverted], idx) => (
        <div
          key={idx}
          style={{ left: `${x}%`, top: `${y}%` }}
          className={`absolute -translate-x-1/2 -translate-y-1/2 ${
            inverted ? 'rotate-180' : ''
          }`}
        >
          <SuitIcon suit={suit} className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
        </div>
      ))}
    </div>
  );
}

function CourtEmblem({ rank, suit, colorClass }: { rank: Rank; suit: Suit; colorClass: string }) {
  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center rounded border border-amber-700/35 bg-gradient-to-b from-amber-50/85 via-stone-50 to-amber-100/60 ${colorClass}`}
    >
      {rank === 14 ? (
        <div className="relative flex flex-col items-center justify-center">
          <div className="rounded-full border border-amber-500/40 bg-amber-400/10 p-2">
            <SuitIcon suit={suit} className="h-7 w-7 sm:h-9 sm:w-9 drop-shadow-sm" />
          </div>
          <div className="mt-1 h-0.5 w-7 bg-amber-600/45" />
        </div>
      ) : (
        <svg viewBox="0 0 64 80" className="h-[86%] w-[88%]" aria-hidden="true">
          <rect
            x="3"
            y="3"
            width="58"
            height="74"
            rx="4"
            fill="none"
            stroke="rgba(180, 130, 40, 0.45)"
            strokeWidth="1.4"
          />
          {rank === 13 && (
            <path
              d="M15 31 L19 16 L27 24 L32 12 L37 24 L45 16 L49 31 Z M15 33 H49 V38 H15 Z"
              fill="rgba(234, 179, 8, 0.95)"
              stroke="rgba(120, 80, 10, 0.75)"
              strokeWidth="1.2"
            />
          )}
          {rank === 12 && (
            <path
              d="M17 32 L21 19 L28 26 L32 15 L36 26 L43 19 L47 32 Z M19 34 H45 V38 H19 Z"
              fill="rgba(234, 179, 8, 0.9)"
              stroke="rgba(120, 80, 10, 0.7)"
              strokeWidth="1.2"
            />
          )}
          {rank === 11 && (
            <path
              d="M21 16 H43 V29 C43 38 32 43 32 43 C32 43 21 38 21 29 Z"
              fill="rgba(234, 179, 8, 0.35)"
              stroke="rgba(160, 110, 20, 0.85)"
              strokeWidth="1.8"
            />
          )}
          <circle cx="32" cy="49" r="7" fill="currentColor" opacity="0.18" />
          <path
            d="M16 71 C16 59 23 55 32 55 C41 55 48 59 48 71"
            fill="currentColor"
            opacity="0.16"
          />
          <text
            x="32"
            y="66"
            textAnchor="middle"
            fill="currentColor"
            fontSize="17"
            fontWeight="700"
            fontFamily="Playfair Display, Georgia, serif"
          >
            {RANK_SHORT[rank]}
          </text>
        </svg>
      )}
    </div>
  );
}

interface CardBackProps {
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export function CardBack({ className = '', size = 'md' }: CardBackProps) {
  const sizeClasses: Record<NonNullable<CardBackProps['size']>, string> = {
    xs: 'w-7 h-10 rounded',
    sm: 'w-12 h-[68px] rounded-md',
    md: 'w-[70px] h-[100px] sm:w-[82px] sm:h-[118px] rounded-lg',
    lg: 'w-[84px] h-[120px] sm:w-[96px] sm:h-[138px] rounded-xl',
  };

  return (
    <div
      className={`relative overflow-hidden border border-stone-200/90 bg-[#FCFBF7] p-1 shadow-lg select-none ${sizeClasses[size]} ${className}`}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[inherit] border border-amber-400/55 bg-gradient-to-br from-[#7c1625] via-[#530d18] to-[#2e060c]">
        <svg className="h-full w-full opacity-50" viewBox="0 0 60 90" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <pattern id="filigree" width="12" height="12" patternUnits="userSpaceOnUse">
              <path d="M6 0 L12 6 L6 12 L0 6 Z" fill="none" stroke="#FBBF24" strokeWidth="0.65" />
              <circle cx="6" cy="6" r="1.15" fill="#FDE047" />
            </pattern>
          </defs>
          <rect width="60" height="90" fill="url(#filigree)" />
        </svg>
        <div className="absolute inset-1.5 rounded-[inherit] border border-amber-300/45" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex h-5 w-5 rotate-45 items-center justify-center border border-amber-300/80 bg-amber-500/25 shadow-inner">
            <div className="h-2 w-2 bg-amber-200/85" />
          </div>
        </div>
      </div>
    </div>
  );
}

interface PlayingCardProps {
  card: Card;
  isTrump?: boolean;
  selectable?: boolean;
  selected?: boolean;
  dimmed?: boolean;
  highlightTarget?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function PlayingCard({
  card,
  isTrump = false,
  selectable = false,
  selected = false,
  dimmed = false,
  highlightTarget = false,
  onClick,
  size = 'md',
  className = '',
}: PlayingCardProps) {
  const red = isRedSuit(card.suit);
  const colorClass = red ? 'text-[#C81E1E]' : 'text-[#14171A]';
  const rankLabel = RANK_SHORT[card.rank];

  const sizeClasses: Record<NonNullable<PlayingCardProps['size']>, string> = {
    sm: 'w-[58px] h-[84px] sm:w-[66px] sm:h-[96px] rounded-lg',
    md: 'w-[74px] h-[108px] sm:w-[88px] sm:h-[126px] rounded-xl',
    lg: 'w-[82px] h-[118px] sm:w-[96px] sm:h-[138px] rounded-xl',
  };

  const InteractiveTag = onClick ? 'button' : 'div';

  return (
    <InteractiveTag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      disabled={onClick ? !selectable && !highlightTarget : undefined}
      aria-label={`${rankLabel} ${card.suit}`}
      className={`group card-linen-face relative flex flex-col justify-between overflow-hidden border p-1 sm:p-1.5 text-left transition-transform duration-150 select-none ${sizeClasses[size]} ${
        selected
          ? 'border-amber-400 card-shadow-lifted -translate-y-4 z-30'
          : highlightTarget
          ? 'border-emerald-400 ring-2 ring-emerald-400/90 card-shadow-lifted cursor-pointer hover:scale-[1.05]'
          : selectable
          ? 'border-amber-300/90 card-shadow-rest cursor-pointer hover:-translate-y-3 hover:border-amber-400'
          : 'border-stone-300/95 card-shadow-rest'
      } ${dimmed ? 'opacity-50 saturate-75' : 'opacity-100'} ${className}`}
    >
      {/* Glossy top-left card sheen */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/80 via-transparent to-amber-100/20"
        aria-hidden="true"
      />

      {/* Trump gold corner indicator */}
      {isTrump && (
        <div
          className="pointer-events-none absolute top-0 right-0 h-4 w-4 bg-gradient-to-bl from-amber-400 via-amber-400/70 to-transparent"
          aria-hidden="true"
        />
      )}

      {/* Top-left corner index */}
      <div className={`relative z-10 flex w-fit flex-col items-center leading-none ${colorClass}`}>
        <span className="text-xs font-extrabold tracking-tight sm:text-sm">{rankLabel}</span>
        <SuitIcon suit={card.suit} className="mt-0.5 h-2.5 w-2.5 sm:h-3 sm:w-3" />
      </div>

      {/* Center pip layout or Court artwork */}
      <div className={`relative z-10 mx-auto my-0.5 w-[66%] flex-1 ${colorClass}`}>
        {card.rank >= 11 ? (
          <CourtEmblem rank={card.rank} suit={card.suit} colorClass={colorClass} />
        ) : (
          <NumberPipGrid rank={card.rank as 6 | 7 | 8 | 9 | 10} suit={card.suit} />
        )}
      </div>

      {/* Bottom-right inverted corner index */}
      <div className={`relative z-10 ml-auto flex w-fit rotate-180 flex-col items-center leading-none ${colorClass}`}>
        <span className="text-xs font-extrabold tracking-tight sm:text-sm">{rankLabel}</span>
        <SuitIcon suit={card.suit} className="mt-0.5 h-2.5 w-2.5 sm:h-3 sm:w-3" />
      </div>
    </InteractiveTag>
  );
}
