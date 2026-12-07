import React, { useState } from 'react';
import { X, Wallet, ShieldCheck, BarChart3, HelpCircle, RotateCcw } from 'lucide-react';
import type { GameId, GameMathStats, WalletTransaction } from '../types/slot';
import { AZTEC_SYMBOLS } from '../engines/aztecGoldEngine';
import { MONKEY_SYMBOLS, MONKEY_HELMET_MIN_TOTAL_BET } from '../engines/crazyMonkeyEngine';
import mathReportRaw from '../data/mathReport.json';
import { SymbolArtwork } from './SymbolArtwork';

interface BaseModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

const ModalFrame: React.FC<BaseModalProps> = ({ open, title, onClose, children }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-amber-500/30 bg-[#0d120f] text-stone-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="font-display text-lg sm:text-xl font-bold text-amber-300">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-stone-300 hover:bg-white/10 hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto p-5 sm:p-6 space-y-5">{children}</div>
      </div>
    </div>
  );
};

export const PaytableModal: React.FC<{
  open: boolean;
  gameId: GameId;
  lineBet: number;
  activeLines?: number;
  onClose: () => void;
}> = ({ open, gameId, lineBet, activeLines, onClose }) => {
  const isAztec = gameId === 'aztec_gold';
  const linesCount = activeLines ?? (isAztec ? 50 : 9);
  const symbols = isAztec ? Object.values(AZTEC_SYMBOLS) : Object.values(MONKEY_SYMBOLS);

  return (
    <ModalFrame
      open={open}
      title={
        isAztec
          ? `Таблиця виплат — Aztec Gold (${linesCount} ліній)`
          : `Таблиця виплат — Crazy Monkey (${linesCount} лін. ×2)`
      }
      onClose={onClose}
    >
      <p className="text-sm text-stone-300 leading-relaxed">
        {isAztec
          ? `Виплати нараховуються зліва направо за ${linesCount} активними лініями (доступно 1–21). Символ Wild (Золотий Ідол) на барабанах 2, 3 і 4 замінює будь-який базовий символ та подвоює виграш лінії (×2). 3+ Вогняних Птахи (Scatter) дарують фріспіни з Бонусним Барабаном множників, а будь-який виграш можна подвоїти через кнопку DOUBLE.`
          : `Активно ${linesCount} ліній (вибір 1, 3, 5, 7 або 9) із двостороннім підрахунком (зліва направо та справа наліво). Wild (Маска Тотему) замінює символи, крім Логотипу та Мавпи. 3+ Мавпи відкривають бонус із 5 мотузками. При загальній ставці від ${MONKEY_HELMET_MIN_TOTAL_BET} крд мавпа отримує захисну каску!`}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {symbols.map((sym) => {
          const payouts = sym.payouts as { 2?: number; 3: number; 4: number; 5: number };
          const isTotalBetMult = 'isScatter' in sym && sym.isScatter;
          const multBase = isTotalBetMult ? lineBet * linesCount : lineBet;

          return (
            <div
              key={sym.id}
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3"
            >
              <div className="h-16 w-16 shrink-0 rounded-lg bg-black/40 p-1.5 border border-white/10">
                <SymbolArtwork symbolId={sym.id} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-sm text-amber-200 truncate">{sym.nameUk}</div>
                {sym.isBonus ? (
                  <p className="mt-1 text-xs text-emerald-300">
                    3+ символи запускають інтерактивний бонусний раунд
                  </p>
                ) : 'isWild' in sym && sym.isWild && payouts[3] === 0 ? (
                  <p className="mt-1 text-xs text-amber-300/90">
                    Замінює символи на барабанах 2–4 та множить виграш лінії на ×2
                  </p>
                ) : (
                  <div className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs font-mono-num text-stone-300">
                    {payouts[2] ? (
                      <span>2× = {(payouts[2] * multBase).toLocaleString('uk-UA')}</span>
                    ) : null}
                    <span>3× = {(payouts[3] * multBase).toLocaleString('uk-UA')}</span>
                    <span>4× = {(payouts[4] * multBase).toLocaleString('uk-UA')}</span>
                    <span className="text-amber-300 font-semibold">
                      5× = {(payouts[5] * multBase).toLocaleString('uk-UA')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
};

export const HelpAndMathModal: React.FC<{
  open: boolean;
  initialTab?: 'rules' | 'math' | 'wallet' | 'jackpot';
  onClose: () => void;
}> = ({ open, initialTab = 'rules', onClose }) => {
  const [tab, setTab] = useState<'rules' | 'math' | 'wallet' | 'jackpot'>(initialTab);
  React.useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);
  const mathGames = mathReportRaw.games as GameMathStats[];

  return (
    <ModalFrame open={open} title="Довідка, Джекпот, Математика та Гаманець" onClose={onClose}>
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        <button
          type="button"
          onClick={() => setTab('rules')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
            tab === 'rules'
              ? 'bg-amber-500 text-stone-950'
              : 'bg-white/5 text-stone-300 hover:bg-white/10'
          }`}
        >
          <HelpCircle className="h-4 w-4" />
          Правила автоматів
        </button>
        <button
          type="button"
          onClick={() => setTab('jackpot')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
            tab === 'jackpot'
              ? 'bg-amber-500 text-stone-950'
              : 'bg-white/5 text-stone-300 hover:bg-white/10'
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          Спільний VIP JACKPOT
        </button>
        <button
          type="button"
          onClick={() => setTab('math')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
            tab === 'math'
              ? 'bg-amber-500 text-stone-950'
              : 'bg-white/5 text-stone-300 hover:bg-white/10'
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          Симуляція 1 000 000 спінів
        </button>
        <button
          type="button"
          onClick={() => setTab('wallet')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
            tab === 'wallet'
              ? 'bg-amber-500 text-stone-950'
              : 'bg-white/5 text-stone-300 hover:bg-white/10'
          }`}
        >
          <Wallet className="h-4 w-4" />
          GameWalletAdapter
        </button>
      </div>

      {tab === 'rules' && (
        <div className="space-y-4 text-sm text-stone-300 leading-relaxed">
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <h3 className="font-display text-base font-bold text-amber-300">Aztec Gold (1–21 лінія)</h3>
            <ul className="mt-2 list-disc pl-5 space-y-1">
              <li>Класична сітка 5×3 з налаштуванням ліній (1–21) і виплатами зліва направо.</li>
              <li>Wild (Золотий Ідол) випадає на барабанах 2, 3, 4 і подвоює виплату лінії (×2).</li>
              <li>3–5 Scatter (Вогняний Птах) дарують 6–15 фріспінів із Бонусним Барабаном множників (×2..×5).</li>
              <li>3+ Золоті Піраміди запускають бонус: три спроби отримати один із шести рівнів — Дерев’яний ×10, Кам’яний ×12, Бронзовий ×15, Срібний ×20, Золотий ×25 або Алмазний ×51 (відкриває Diamond Bonus).</li>
              <li>Множник застосовується до повної ставки за спін. У кожній спробі результат визначається випадково; наступна спроба може замінити попередній результат. Алмазний рівень запускає окремий Diamond Bonus.</li>
              <li>Відкриття Алмазної піраміди переводить у Супербонус «Алмазна Кімната» (5×5 блоків знизу вгору): Шаман Ацтеків відкриває весь рядок скарбів, Дракон на 5-му рівні дає ×390, а Кобра зупиняє підйом зі збереженням усіх призів.</li>
            </ul>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <h3 className="font-display text-base font-bold text-emerald-300">Crazy Monkey (1/3/5/7/9 ліній)</h3>
            <ul className="mt-2 list-disc pl-5 space-y-1">
              <li>Двосторонній підрахунок комбінацій (від 1-го та від 5-го барабана).</li>
              <li>3+ Мавпи запускають бонус «5 мотузок» (вибір кліком або кнопками 1 / 3 / 5 / 7 / 9 LINE). Ставка від 45 крд дає захисну каску проти першого падіння кокоса, цеглини чи ковадла.</li>
              <li>Пройшовши всі 5 мотузок, гравець потрапляє у Супербонус з двома таємними кам’яними табличками «?» (вибір 3 LINE або 7 LINE): за однією приховано великий скарб (×35..×100), за іншою — Череп (виграш із мотузок при цьому повністю зберігається).</li>
            </ul>
          </div>
        </div>
      )}

      {tab === 'jackpot' && (
        <div className="space-y-4 text-sm text-stone-300 leading-relaxed">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
            <h3 className="font-display text-base font-bold text-amber-300">
              Додатковий VIP Jackpot «Дикого Полісся»
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-stone-200">
              4-рівневий накопичувальний джекпот (<strong>MINI · MINOR · MAJOR · GRAND</strong>) є власною VIP-надбудовою клубу «Дике Полісся» поверх класичних правил автоматів Aztec Gold і Crazy Monkey 2005–2007 років.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono-num">
              <thead>
                <tr className="border-b border-white/15 text-stone-400 font-sans">
                  <th className="py-2 pr-3">Рівень</th>
                  <th className="py-2 pr-3">Стартовий фонд</th>
                  <th className="py-2 pr-3">Відрахування зі ставки</th>
                  <th className="py-2">Базовий шанс (при ставці 50)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                <tr>
                  <td className="py-2 pr-3 font-bold text-emerald-300">MINI VIP</td>
                  <td className="py-2 pr-3">250 крд</td>
                  <td className="py-2 pr-3">0.35%</td>
                  <td className="py-2">0.050% (~1 / 2 000)</td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-bold text-cyan-300">MINOR VIP</td>
                  <td className="py-2 pr-3">1 250 крд</td>
                  <td className="py-2 pr-3">0.30%</td>
                  <td className="py-2">0.010% (~1 / 10 000)</td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-bold text-fuchsia-300">MAJOR VIP</td>
                  <td className="py-2 pr-3">6 500 крд</td>
                  <td className="py-2 pr-3">0.25%</td>
                  <td className="py-2">0.00192% (~1 / 52 000)</td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-bold text-amber-300">GRAND VIP</td>
                  <td className="py-2 pr-3">25 000 крд</td>
                  <td className="py-2 pr-3">0.15%</td>
                  <td className="py-2">0.00040% (~1 / 250 000)</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="text-xs text-stone-400">
            Загалом 1.05% від кожної платної ставки поповнює 4 фонди (разом із резервним стартовим фондом це дає ~2.00% Jackpot RTP). Шанс розіграшу масштабується пропорційно ставці (від ×0.18 до ×10.0), щоб очікуване повернення залишалось однаковим на будь-якій ставці. Після виграшу відповідний пул миттєво скидається до свого стартового фонду.
          </p>
        </div>
      )}

      {tab === 'math' && (
        <div className="space-y-4">
          <p className="text-xs text-stone-400">
            Документована математична реконструкція, перевірена реальною симуляцією по 1 000 000 незалежних спінів для кожного автомата.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mathGames.map((g) => (
              <div
                key={g.gameId}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-2.5"
              >
                <div className="font-display text-base font-bold text-amber-300">{g.title}</div>
                <div className="grid grid-cols-2 gap-2 text-xs font-mono-num">
                  <div className="rounded-lg bg-black/30 p-2">
                    <div className="text-stone-400 font-sans">Загальний RTP</div>
                    <div className="text-base font-bold text-emerald-300">{g.rtpPercent.toFixed(2)}%</div>
                  </div>
                  <div className="rounded-lg bg-black/30 p-2">
                    <div className="text-stone-400 font-sans">Волатильність</div>
                    <div className="text-sm font-bold text-amber-200">{g.volatilityLabel} (σ {g.stdDeviation})</div>
                  </div>
                  <div className="rounded-lg bg-black/30 p-2">
                    <div className="text-stone-400 font-sans">Частота виграшів</div>
                    <div className="text-sm font-bold text-stone-100">{g.hitFrequencyPercent.toFixed(2)}%</div>
                  </div>
                  <div className="rounded-lg bg-black/30 p-2">
                    <div className="text-stone-400 font-sans">Бонус (1 на спінів)</div>
                    <div className="text-sm font-bold text-stone-100">1 / {g.bonusOneInSpins}</div>
                  </div>
                </div>
                <div className="text-xs text-stone-300 space-y-1 pt-1">
                  <div>База: {g.baseRtpPercent.toFixed(2)}% · Бонуси: {g.bonusRtpPercent.toFixed(2)}%</div>
                  <div>Макс. зафіксований виграш: ×{g.maxWinMultiplier.toFixed(1)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'wallet' && (
        <div className="space-y-3 text-sm text-stone-300 leading-relaxed">
          <p>
            Усі фінансові операції проходять через абстракцію <code className="text-amber-300">GameWalletAdapter</code> (<code className="text-stone-400">src/wallet/GameWalletAdapter.ts</code>).
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong className="text-stone-100">getBalance()</strong> — отримання поточного балансу гравця;</li>
            <li><strong className="text-stone-100">debitStake()</strong> — атомарне списання ставки з idempotencyKey;</li>
            <li><strong className="text-stone-100">creditWin()</strong> — нарахування виграшу після спіну, бонусу, джекпоту або ризик-гри;</li>
            <li><strong className="text-stone-100">refundOnError()</strong> — повернення ставки при технічному збої;</li>
            <li><strong className="text-stone-100">getHistory()</strong> — журнал операцій.</li>
          </ul>
          <p className="text-xs text-emerald-300/90">
            Наразі працює автономний демонстраційний режим. Детальна інструкція серверної інтеграції описана в файлі docs/WALLET_INTEGRATION.md.
          </p>
        </div>
      )}
    </ModalFrame>
  );
};

export const HistoryModal: React.FC<{
  open: boolean;
  transactions: WalletTransaction[];
  balance: number;
  onTopUpDemo: () => void;
  onClose: () => void;
}> = ({ open, transactions, balance, onTopUpDemo, onClose }) => {
  return (
    <ModalFrame open={open} title="Історія операцій гаманця (Демо-режим)" onClose={onClose}>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/25 bg-amber-500/10 p-4">
        <div className="flex items-center gap-3">
          <Wallet className="h-6 w-6 text-amber-300" />
          <div>
            <div className="text-xs text-stone-300">Демонстраційний баланс</div>
            <div className="font-mono-num text-xl font-bold text-amber-300">
              {balance.toLocaleString('uk-UA', { maximumFractionDigits: 2 })} КРД
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onTopUpDemo}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-amber-400 transition"
        >
          <RotateCcw className="h-4 w-4" />
          Поповнити демо до 10 000
        </button>
      </div>

      {transactions.length === 0 ? (
        <div className="py-10 text-center text-sm text-stone-400">
          Поки що немає жодної транзакції. Зробіть перше обертання!
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-stone-400">
                <th className="py-2 pr-3">Час</th>
                <th className="py-2 pr-3">Операція</th>
                <th className="py-2 pr-3">Опис</th>
                <th className="py-2 pr-3 text-right">Сума</th>
                <th className="py-2 text-right">Баланс</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono-num">
              {transactions.map((tx) => {
                const isCredit = tx.type === 'CREDIT_WIN' || tx.type === 'DEMO_TOPUP' || tx.type === 'REFUND_ERROR';
                return (
                  <tr key={tx.id} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-3 text-stone-400 whitespace-nowrap">
                      {new Date(tx.timestamp).toLocaleTimeString('uk-UA')}
                    </td>
                    <td className="py-2.5 pr-3 font-sans whitespace-nowrap">
                      <span
                        className={
                          tx.type === 'CREDIT_WIN'
                            ? 'text-emerald-300 font-semibold'
                            : tx.type === 'REFUND_ERROR'
                            ? 'text-sky-300 font-semibold'
                            : tx.type === 'DEMO_TOPUP'
                            ? 'text-amber-300 font-semibold'
                            : 'text-stone-300'
                        }
                      >
                        {tx.type === 'DEBIT_STAKE'
                          ? 'Ставка'
                          : tx.type === 'CREDIT_WIN'
                          ? 'Виграш'
                          : tx.type === 'REFUND_ERROR'
                          ? 'Повернення'
                          : 'Демо-поповнення'}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-sans text-stone-300 max-w-[220px] truncate">
                      {tx.description}
                    </td>
                    <td
                      className={`py-2.5 pr-3 text-right font-semibold whitespace-nowrap ${
                        isCredit ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isCredit ? '+' : '-'}
                      {tx.amount.toLocaleString('uk-UA', { maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 text-right text-stone-200 whitespace-nowrap">
                      {tx.balanceAfter.toLocaleString('uk-UA', { maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </ModalFrame>
  );
};
