import React, { useState } from 'react';
import { BackdropMode, FontPairingId, FrameStyleVariant } from '../../types/design';
import {
  FairytaleButton,
  FairytaleInput,
  MobileArtboard,
  ParchmentCard,
  StorybookWindowShell,
  useThemePalette,
} from '../FairytaleUI';
import { IconQuillChat, IconShieldAdmin } from '../FairytaleIcons';

interface Props {
  variant: FrameStyleVariant;
  fontPairing: FontPairingId;
  backdropMode: BackdropMode;
}

const MESSAGES = [
  {
    id: 1,
    sender: 'Михайло Лісовик',
    rank: 'Блукач',
    time: '06:40',
    text: 'Хто знає, на що сьогодні бере линь біля старого мосту?',
    own: true,
  },
  {
    id: 2,
    sender: 'Оксана Рибалка',
    rank: 'Отаманша',
    time: '06:41',
    text: 'На гнойового черв’яка йде чудово! Але тримай натяг, бо під корчем сом крутиться.',
    own: false,
  },
  {
    id: 3,
    sender: 'Гнат Копач',
    rank: 'Шукач',
    time: '06:43',
    text: 'Продам срібний дукат або обміняю на котушку для металошукача!',
    own: false,
  },
];

export const Specimen09Chat: React.FC<Props> = ({
  variant,
  fontPairing,
  backdropMode,
}) => {
  const palette = useThemePalette(variant);
  const [channel, setChannel] = useState<'town' | 'fish' | 'trade'>('town');
  const [msgInput, setMsgInput] = useState('');
  const [showAdmin, setShowAdmin] = useState(false);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setShowAdmin(!showAdmin)}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
            showAdmin
              ? 'bg-[#8E5B34] text-[#F6EBD8] border border-[#E4BD67]'
              : 'bg-[#2A241E] text-[#C8BCA6] border border-[#8E5B34]/40'
          }`}
        >
          {showAdmin ? 'Сховати адмін-панель' : 'Показати адмін-функції'}
        </button>
      </div>

      <MobileArtboard
        scene="forest"
        backdropMode={backdropMode}
        fontPairing={fontPairing}
        caption="Міський чат: прозорий простір між стрічками повідомлень + компактна панель модерації."
      >
        <StorybookWindowShell
          title="Міський чат"
          variant={variant}
          topRightSlot={
            <button
              type="button"
              onClick={() => setShowAdmin(!showAdmin)}
              aria-label="Адмін-функції"
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#F8EBD4] cursor-pointer shrink-0"
              style={{
                background: showAdmin ? palette.buttonPrimaryGrad : palette.ribbonGrad,
                border: `1.5px solid ${palette.goldStroke}`,
              }}
            >
              <IconShieldAdmin className="w-4.5 h-4.5" />
            </button>
          }
        >
          {/* Channel Tabs */}
          <div className="grid grid-cols-3 gap-1.5 mb-2.5">
            {[
              { id: 'town', label: 'Міський' },
              { id: 'fish', label: 'Рибалки' },
              { id: 'trade', label: 'Торг' },
            ].map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setChannel(c.id as 'town' | 'fish' | 'trade')}
                className="min-h-[38px] rounded-xl text-xs font-bold cursor-pointer text-[#FDF4E3]"
                style={{
                  background:
                    channel === c.id ? palette.buttonPrimaryGrad : 'rgba(26, 17, 9, 0.34)',
                  border: `1.5px solid ${palette.goldStroke}`,
                }}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* Optional Admin Functions Drawer */}
          {showAdmin && (
            <ParchmentCard variant={variant} deckled={false} className="p-2.5 mb-2.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-[#27180D]">
                <span className="flex items-center gap-1.5">
                  <IconShieldAdmin className="w-4 h-4 text-[#8E5B34]" />
                  Адміністративні функції
                </span>
                <span className="text-[10px] text-[#486435]">Модератор</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  className="py-1.5 rounded-lg bg-[#E2C794] text-[#27180D] text-[11px] font-bold cursor-pointer"
                >
                  Тиша 15 хв
                </button>
                <button
                  type="button"
                  className="py-1.5 rounded-lg bg-[#486435] text-[#F9EEDB] text-[11px] font-bold cursor-pointer"
                >
                  Закріпити
                </button>
                <button
                  type="button"
                  className="py-1.5 rounded-lg bg-[#9E3929] text-[#FCEBD2] text-[11px] font-bold cursor-pointer"
                >
                  Очистити
                </button>
              </div>
            </ParchmentCard>
          )}

          {/* Transparent Message Stream */}
          <div className="flex-1 space-y-2.5 overflow-y-auto fairy-scroll pr-1">
            {MESSAGES.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.own ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl p-3 ${
                    m.own ? 'parchment-surface text-[#27180D]' : 'parchment-surface-soft text-[#27180D]'
                  }`}
                  style={{
                    border: `1.5px solid ${m.own ? '#486435' : palette.frameMid}`,
                  }}
                >
                  <div className="flex items-center justify-between gap-3 mb-1">
                    <span className="text-[11px] font-extrabold text-[#543520]">
                      {m.sender} · <span className="text-[#486435]">{m.rank}</span>
                    </span>
                    <span className="text-[10px] text-[#7B5F44] tabular-nums">
                      {m.time}
                    </span>
                  </div>
                  <p className="text-xs leading-snug">{m.text}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Input Bar */}
          <div className="flex items-center gap-2 pt-2.5 mt-auto">
            <div className="flex-1">
              <FairytaleInput
                value={msgInput}
                onChange={setMsgInput}
                placeholder="Написати в чат..."
                variant={variant}
              />
            </div>
            <FairytaleButton
              kind="wood-primary"
              variant={variant}
              icon={<IconQuillChat className="w-4 h-4" />}
              className="px-3.5"
            >
              Надісл.
            </FairytaleButton>
          </div>
        </StorybookWindowShell>
      </MobileArtboard>
    </div>
  );
};
