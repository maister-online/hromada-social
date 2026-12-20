import React, { useState } from 'react';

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
  const [confirmNewGame, setConfirmNewGame] = useState(false);

  const confirmStartNewGame = () => {
    setConfirmNewGame(false);
    onNewGame();
  };

  return (
    <div className="dp-title-screen relative w-full h-full min-h-0 flex flex-col overflow-hidden bg-transparent">
      <img
        src={`${import.meta.env.BASE_URL}${encodeURIComponent('Надпис_Дике_Полісся_українською_1c88db2c_2K.jpg')}`}
        alt="Заставка гри «Дике Полісся»"
        className="fixed inset-0 z-0 h-[100dvh] w-screen object-cover object-center bg-black"
        draggable={false}
      />
      <div className="absolute inset-0 bg-black/20 pointer-events-none" />
      <style>{`@keyframes menuReveal { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }`}</style>
      <main className={`relative z-10 flex-1 flex items-center justify-start px-4 py-4 sm:px-8 transition-all duration-700 ease-out ${menuVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"}`}>
        <div className="title-menu-panel flex w-full max-w-[310px] flex-col items-stretch gap-2 p-3 animate-[menuReveal_900ms_ease-out_both]">
          {hasSave && (
            <button
              type="button"
              onClick={onContinue}
              className="btn-tactile btn-primary-forged min-h-[48px] w-full px-5 py-3 text-left font-bold text-sm cursor-pointer"
            >
              Завантажити
            </button>
          )}
          <button
            type="button"
            onClick={() => setConfirmNewGame(true)}
            className="btn-tactile btn-primary-forged min-h-[52px] px-7 py-3 font-bold text-sm rounded-xl cursor-pointer"
          >
            Нова гра
          </button>
        </div>
      </main>

      {confirmNewGame && (
        <div className="dp-new-game-confirm fixed inset-0 z-[100] flex items-center justify-center p-4" role="presentation">
          <button
            type="button"
            className="absolute inset-0 bg-black/75"
            aria-label="Закрити підтвердження"
            onClick={() => setConfirmNewGame(false)}
          />
          <section
            className="dp-new-game-confirm-window relative z-10 w-full max-w-sm p-5"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dp-new-game-confirm-title"
          >
            <h2 id="dp-new-game-confirm-title" className="mb-3 text-lg font-bold">Почати нову гру?</h2>
            <p className="dp-explanatory-copy mb-5 text-sm leading-relaxed">
              Поточний прогрес буде замінено новою грою. Ви впевнені, що хочете почати спочатку?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                className="dp-confirm-cancel min-h-11 flex-1 rounded-lg px-4 py-2 font-semibold"
                onClick={() => setConfirmNewGame(false)}
              >
                Скасувати
              </button>
              <button
                type="button"
                className="dp-confirm-accept min-h-11 flex-1 rounded-lg px-4 py-2 font-semibold"
                onClick={confirmStartNewGame}
              >
                Так, почати
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
