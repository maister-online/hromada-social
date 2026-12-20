import { X } from 'lucide-react';
import { soundFx } from '../utils/sound';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export function RulesModal({ open, onClose }: RulesModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
    >
      <div className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-amber-500/25 bg-[#101915] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 id="rules-modal-title" className="font-display text-2xl font-semibold text-amber-100">
            Правила гри «Підкидний та Перевідний дурень»
          </h2>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onClose();
            }}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Закрити правила"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="custom-scrollbar space-y-5 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-stone-300">
          <section className="space-y-1.5">
            <h3 className="text-base font-semibold text-amber-300">1. Колода та роздача</h3>
            <p className="dp-explanatory-copy">
              Використовується класична колода з 36 карт (від шістки до туза у чотирьох мастях).
              Кожен гравець отримує по 6 карт. Нижня карта колоди перевертається горілиць і
              визначає козирну масть на всю партію. Першим ходить гравець із наймолодшим козирем
              на руках.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-base font-semibold text-amber-300">2. Атака та підкидання</h3>
            <p className="dp-explanatory-copy">
              Гравець, чия черга атакувати, викладає будь-яку карту під захисника (наступного за
              годинниковою стрілкою). Після початку ходу всі інші гравці можуть підкидати карти
              того ж номіналу, що вже є на столі (з атакуючих або захисних карт).
            </p>
            <p className="dp-explanatory-copy" className="text-stone-400">
              Обмеження: в одному розіграші не може бути більше 6 атакуючих карт і не більше, ніж
              було карт у захисника на початку його захисту.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-base font-semibold text-amber-300">3. Захист</h3>
            <p className="dp-explanatory-copy">
              Кожну атакуючу карту потрібно побити старшою картою тієї ж масті або будь-яким
              козирем. Козир можна побити лише старшим козирем. Якщо захисник не може або не
              бажає відбиватися, він натискає «Взяти карти» та забирає всі карти зі столу собі в
              руку, пропускаючи наступну атаку.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-base font-semibold text-amber-300">
              4. Особливість режиму «Перевідний дурень»
            </h3>
            <p className="dp-explanatory-copy">
              Якщо обрано режим «Перевідний», гравець, який захищається, може не бити атаку, а
              перевести її на наступного активного гравця за годинниковою стрілкою. Для цього
              потрібно покласти на стіл карту такого самого номіналу, як атакуюча карта.
            </p>
            <p className="dp-explanatory-copy" className="text-stone-400">
              Умови переводу: жодна карта на столі ще не повинна бути побита в поточному розіграші,
              а в наступного гравця має бути достатньо карт на руках, щоб прийняти всю переведену
              атаку (разом із новою картою, не більше 6 карт).
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-base font-semibold text-amber-300">5. Завершення ходу та добір</h3>
            <p className="dp-explanatory-copy">
              Якщо захисник відбив усі карти й атакуючі натиснули «Бито», карти йдуть у відбій, а
              захисник отримує право першого ходу. Після кожного ходу гравці добирають карти з
              колоди до шести: спочатку атакуючий, далі інші за годинниковою стрілкою, і останнім
              — захисник.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-base font-semibold text-amber-300">6. Переможець та дурень</h3>
            <p className="dp-explanatory-copy">
              Коли колода закінчується, гра триває без добору. Гравець, який першим позбувся всіх
              карт, стає переможцем і виходить з гри. Останній гравець, у якого залишилися карти на
              руках, оголошується дурнем.
            </p>
          </section>
        </div>

        <div className="border-t border-white/10 px-6 py-4 text-right">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onClose();
            }}
            className="rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-stone-950 transition-colors hover:bg-amber-400"
          >
            Зрозуміло
          </button>
        </div>
      </div>
    </div>
  );
}
