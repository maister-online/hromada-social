import React from 'react';
import { FairytaleButton, FairytaleFrameOverlay } from './FairytaleUI';

interface TitleScreenProps {
  menuVisible: boolean;
  hasSave: boolean;
  onNewGame: () => void;
  onContinue: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  menuVisible,
  hasSave,
  onNewGame,
  onContinue,
}) => {
  return (
    <div className="relative w-full h-full min-h-0 flex flex-col overflow-hidden bg-transparent">

      <img
        src={`${import.meta.env.BASE_URL}${encodeURIComponent('Надпис_Дике_Полісся_українською_1c88db2c_2K.jpg')}`}
        alt="Заставка гри «Дике Полісся»"
        className="fixed inset-0 z-0 h-[100dvh] w-screen object-cover object-center bg-black"
        draggable={false}
      />
      <div className="absolute inset-0 bg-black/20 pointer-events-none" />
      <style>{`@keyframes menuReveal { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }`}</style>
      <main className={`relative z-10 flex-1 flex items-center justify-start px-4 py-4 sm:px-8 transition-all duration-700 ease-out ${menuVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"}`}>
        <div className="wp-framed-window relative title-menu-panel flex w-full max-w-[310px] flex-col items-stretch gap-2 p-3 animate-[menuReveal_900ms_ease-out_both]">
          <FairytaleFrameOverlay />
          {hasSave && (
            <FairytaleButton
              kind="wood-primary"
              variant="oak"
              onClick={onContinue}
              className="!min-h-[48px] !w-full !justify-start !px-5 !text-left !text-sm"
            >
              Завантажити
            </FairytaleButton>
          )}
          <FairytaleButton
            kind="wood-primary"
            variant="oak"
            onClick={onNewGame}
            className="!min-h-[52px] !w-full !px-7 !text-sm"
          >
            Нова гра
          </FairytaleButton>
        </div>
      </main>

    </div>
  );
};
