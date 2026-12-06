import { Check, Hand, Shield, Swords } from 'lucide-react';
import { motion } from 'motion/react';
import type { ClientPlayerView } from '../shared/types';
import { AvatarPortrait } from './AvatarPortrait';

interface OpponentSeatProps {
  player: ClientPlayerView;
  isAttacker: boolean;
  isDefender: boolean;
  hasPassed: boolean;
  isTaking: boolean;
  isDurak: boolean;
  compact?: boolean;
}

export function OpponentSeat({
  player,
  isAttacker,
  isDefender,
  hasPassed,
  isTaking,
  isDurak,
  compact = false,
}: OpponentSeatProps) {
  let statusText = 'Очікує';
  let statusColor = 'text-stone-400';

  if (!player.isConnected) {
    statusText = 'Відключився';
    statusColor = 'text-amber-300';
  } else if (player.isOut) {
    statusText = 'Вийшов з гри';
    statusColor = 'text-emerald-300';
  } else if (isTaking) {
    statusText = 'Забирає карти';
    statusColor = 'text-rose-300';
  } else if (isDefender) {
    statusText = 'Захищається';
    statusColor = 'text-emerald-300';
  } else if (isAttacker) {
    statusText = 'Атакує';
    statusColor = 'text-amber-300';
  } else if (hasPassed) {
    statusText = 'Бито · Пас';
    statusColor = 'text-stone-300';
  }

  const activeRing = isAttacker
    ? 'ring-2 ring-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.5)]'
    : isDefender
    ? 'ring-2 ring-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.5)]'
    : 'ring-1 ring-amber-200/20';

  const visibleBackCount = Math.min(player.cardCount, 6);

  return (
    <motion.div
      layout
      animate={{
        scale: isAttacker || isDefender ? 1.03 : 1,
      }}
      transition={{ duration: 0.2 }}
      className={`game-plaque relative flex items-center gap-2.5 rounded-2xl border px-3 py-2 backdrop-blur-md transition-colors ${
        isAttacker
          ? 'border-amber-400/80 shadow-[0_0_28px_rgba(245,158,11,0.22)]'
          : isDefender
          ? 'border-emerald-400/80 shadow-[0_0_28px_rgba(16,185,129,0.22)]'
          : 'border-amber-500/20'
      } ${!player.isConnected ? 'opacity-70' : 'opacity-100'} ${
        compact ? 'min-w-[144px] max-w-[190px]' : 'min-w-[178px] max-w-[235px]'
      }`}
    >
      {/* Active turn corner emblem */}
      {(isAttacker || isDefender || isTaking || hasPassed) && !player.isOut && (
        <div
          className={`absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full border shadow-md ${
            isTaking
              ? 'border-rose-300 bg-rose-600 text-white'
              : isDefender
              ? 'border-emerald-200 bg-emerald-500 text-stone-950'
              : isAttacker
              ? 'border-amber-200 bg-amber-400 text-stone-950'
              : 'border-stone-400 bg-stone-700 text-stone-100'
          }`}
          aria-hidden="true"
        >
          {isTaking ? (
            <Hand className="h-3.5 w-3.5" />
          ) : isDefender ? (
            <Shield className="h-3.5 w-3.5" />
          ) : isAttacker ? (
            <Swords className="h-3.5 w-3.5" />
          ) : (
            <Check className="h-3.5 w-3.5" />
          )}
        </div>
      )}

      <div className="relative shrink-0">
        <AvatarPortrait
          avatarId={player.avatarId}
          name={player.name}
          sizeClass={compact ? 'h-10 w-10 sm:h-11 sm:w-11' : 'h-12 w-12'}
          ringClass={activeRing}
        />
        {!player.isOut && (
          <motion.span
            key={player.cardCount}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.18 }}
            className="font-mono-num absolute -right-1 -bottom-1 flex h-5 min-w-[20px] items-center justify-center rounded-full border border-stone-900 bg-gradient-to-b from-amber-300 to-amber-500 px-1 text-[11px] font-extrabold text-stone-950 shadow"
          >
            {player.cardCount}
          </motion.span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-1">
          <span className="truncate text-xs font-bold text-white sm:text-sm">
            {player.name}
          </span>
          {isDurak && <span className="text-[11px] font-bold text-rose-400">Дурень</span>}
        </div>
        <div className={`truncate text-[11px] font-semibold ${statusColor}`}>{statusText}</div>

        {/* Miniature 3D card fan representing opponent hand */}
        {!player.isOut && visibleBackCount > 0 && (
          <div className="mt-1.5 flex items-center" aria-hidden="true">
            {Array.from({ length: visibleBackCount }).map((_, idx) => (
              <div
                key={idx}
                style={{
                  marginLeft: idx === 0 ? 0 : -6,
                  transform: `rotate(${(idx - (visibleBackCount - 1) / 2) * 6}deg)`,
                }}
                className="h-4.5 w-3 rounded-[2px] border border-amber-300/75 bg-gradient-to-br from-[#7c1625] to-[#32080f] shadow"
              />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
