import React from 'react';
import type { LineWin } from '../types/slot';

interface PaylineOverlayProps {
  lineWins: LineWin[];
  paylines: readonly number[][];
  accentColor?: string;
}

const LINE_PALETTE = [
  '#fbbf24',
  '#34d399',
  '#f97316',
  '#38bdf8',
  '#f43f5e',
  '#a3e635',
  '#facc15',
];

export const PaylineOverlay: React.FC<PaylineOverlayProps> = ({
  lineWins,
  paylines,
  accentColor,
}) => {
  if (lineWins.length === 0) return null;

  // Map reel [0..4] -> x in [10, 30, 50, 70, 90] (percentage of viewBox 100x60)
  // Map row [0..2] -> y in [10, 30, 50]
  const reelX = (r: number) => 10 + r * 20;
  const rowY = (row: number) => 10 + row * 20;

  return (
    <svg
      viewBox="0 0 100 60"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
    >
      {lineWins.slice(0, 8).map((win, idx) => {
        const path = paylines[win.lineIndex];
        if (!path) return null;
        const points = path.map((row, r) => `${reelX(r)},${rowY(row)}`).join(' ');
        const stroke = accentColor ?? LINE_PALETTE[idx % LINE_PALETTE.length];

        return (
          <g key={`${win.lineIndex}-${idx}`}>
            <polyline
              points={points}
              fill="none"
              stroke={stroke}
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity="0.28"
            />
            <polyline
              points={points}
              fill="none"
              stroke={stroke}
              strokeWidth="0.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity="0.92"
            />
          </g>
        );
      })}
    </svg>
  );
};
