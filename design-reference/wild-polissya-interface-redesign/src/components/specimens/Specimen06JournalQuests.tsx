import React, { useState } from 'react';
import { BackdropMode, FontPairingId, FrameStyleVariant } from '../../types/design';
import {
  FairytaleButton,
  FairytaleProgressBar,
  MobileArtboard,
  ParchmentCard,
  StorybookWindowShell,
  useThemePalette,
} from '../FairytaleUI';
import { IconFish, IconRelicCoin, IconScroll } from '../FairytaleIcons';

interface Props {
  variant: FrameStyleVariant;
  fontPairing: FontPairingId;
  backdropMode: BackdropMode;
}

export const Specimen06JournalQuests: React.FC<Props> = ({
  variant,
  fontPairing,
  backdropMode,
}) => {
  const palette = useThemePalette(variant);
  const [tab, setTab] = useState<'quests' | 'journal' | 'bestiary'>('quests');

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {[
          { id: 'quests', label: 'Завдання та квести' },
          { id: 'journal', label: 'Журнал гравця' },
          { id: 'bestiary', label: 'Бестіарій' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'quests' | 'journal' | 'bestiary')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              tab === t.id
                ? 'bg-[#486435] text-[#F6EBD8] border border-[#CCA046]'
                : 'bg-[#2A241E] text-[#C8BCA6] border border-[#8E5B34]/40'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <MobileArtboard
        scene="forest"
        backdropMode={backdropMode}
        fontPairing={fontPairing}
        caption="Книга пригод: квести, хроніка подій та бестіарій Полісся з прозорим простором між сувоями."
      >
        <StorybookWindowShell title="Щоденник мандрівника" variant={variant}>
          <div className="grid grid-cols-3 gap-1.5 mb-2.5">
            {[
              { id: 'quests', label: 'Квести' },
              { id: 'journal', label: 'Журнал' },
              { id: 'bestiary', label: 'Бестіарій' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as 'quests' | 'journal' | 'bestiary')}
                className="min-h-[40px] rounded-xl text-xs font-bold cursor-pointer text-[#FDF4E3]"
                style={{
                  background:
                    tab === t.id ? palette.buttonPrimaryGrad : 'rgba(26, 17, 9, 0.34)',
                  border: `1.5px solid ${palette.goldStroke}`,
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'quests' && (
            <div className="flex-1 space-y-2.5 overflow-y-auto fairy-scroll pr-1">
              <ParchmentCard variant={variant} waxSeal className="p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-extrabold text-[#8E5B34]">
                      Головне завдання · Староста
                    </span>
                    <h4 className="font-fairy-display text-base font-bold text-[#27180D]">
                      Юшка для болотного свята
                    </h4>
                  </div>
                  <span className="text-xs font-extrabold text-[#486435] tabular-nums">
                    +350 зол.
                  </span>
                </div>
                <p className="text-xs text-[#4A3222] leading-snug">
                  Злови п’ять золотистих карасів на вранішній зорі, доки кухар не заснув біля казана.
                </p>
                <FairytaleProgressBar
                  value={4}
                  max={5}
                  label="Карась золотистий"
                  tone="moss"
                  variant={variant}
                />
                <FairytaleButton
                  kind="transparent-moss"
                  variant={variant}
                  className="w-full min-h-[38px] text-xs !text-[#27180D] !border-[#486435]"
                >
                  Відстежувати на березі
                </FairytaleButton>
              </ParchmentCard>

              <ParchmentCard variant={variant} deckled={false} className="p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-extrabold text-[#486435]">
                      Виконано · Коваль Гнат
                    </span>
                    <h4 className="font-fairy-display text-base font-bold text-[#27180D]">
                      Старі підкови на щастя
                    </h4>
                  </div>
                  <span className="text-xs font-extrabold text-[#8E5B34] tabular-nums">
                    +200 зол.
                  </span>
                </div>
                <FairytaleProgressBar
                  value={3}
                  max={3}
                  label="Іржаві підкови"
                  tone="gold"
                  variant={variant}
                />
                <FairytaleButton kind="wood-primary" variant={variant} className="w-full min-h-[40px]">
                  Забрати нагороду
                </FairytaleButton>
              </ParchmentCard>
            </div>
          )}

          {tab === 'journal' && (
            <div className="flex-1 space-y-2 overflow-y-auto fairy-scroll pr-1">
              {[
                {
                  time: 'Сьогодні, 06:42',
                  text: 'Спіймано Линь золотистий (1.42 кг) на гнойового черв’яка біля очерету.',
                  icon: IconFish,
                },
                {
                  time: 'Сьогодні, 06:15',
                  text: 'Металошукач засік чистий сигнал VDI 82. Знайдено Срібний дукат XVII ст.',
                  icon: IconRelicCoin,
                },
                {
                  time: 'Вчора, 21:10',
                  text: 'Завершено завдання «Ліхтар для поромника». Отримано нову волосінь.',
                  icon: IconScroll,
                },
              ].map((log) => {
                const Icon = log.icon;
                return (
                  <ParchmentCard
                    key={log.time}
                    variant={variant}
                    deckled={false}
                    className="p-3 flex items-start gap-2.5"
                  >
                    <Icon className="w-5 h-5 text-[#6E492B] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[10px] font-bold text-[#8E5B34] tabular-nums">
                        {log.time}
                      </div>
                      <p className="text-xs text-[#27180D] leading-snug mt-0.5">
                        {log.text}
                      </p>
                    </div>
                  </ParchmentCard>
                );
              })}
            </div>
          )}

          {tab === 'bestiary' && (
            <div className="flex-1 space-y-2.5 overflow-y-auto fairy-scroll pr-1">
              <ParchmentCard variant={variant} waxSeal className="p-3.5 space-y-2">
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      background: palette.ribbonGrad,
                      border: `1.5px solid ${palette.goldStroke}`,
                    }}
                  >
                    <IconFish className="w-6 h-6 text-[#E4BD67]" />
                  </div>
                  <div>
                    <h4 className="font-fairy-display text-base font-bold text-[#27180D]">
                      Щука Поліська Зубата
                    </h4>
                    <div className="text-[11px] text-[#5D4029] tabular-nums">
                      Рекорд: 8.7 кг · Глибина: 1.5–4.0 м
                    </div>
                  </div>
                </div>
                <p className="text-xs text-[#4A3222] leading-snug">
                  Полює із засідок під корчами. Полюбляє блискучі блешні, але інколи може перекусити тонку волосінь одним поглядом.
                </p>
              </ParchmentCard>

              <ParchmentCard variant={variant} deckled={false} className="p-3.5 space-y-1.5">
                <h4 className="font-fairy-display text-base font-bold text-[#27180D]">
                  Карась Золотистий
                </h4>
                <div className="text-[11px] text-[#5D4029] tabular-nums">
                  Рекорд: 1.9 кг · Найкраще клює: 05:00–09:00
                </div>
                <p className="text-xs text-[#4A3222] leading-snug">
                  Спокійна риба тихих заток. Обожнює запарений хліб із кропом і хробака.
                </p>
              </ParchmentCard>
            </div>
          )}
        </StorybookWindowShell>
      </MobileArtboard>
    </div>
  );
};
