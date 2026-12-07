import React, { useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Crown,
  Flame,
  Gem,
  Play,
  Plus,
  Shield,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { JackpotTier } from '../engines/jackpotEngine';
import { ДЖЕКПОТ_CONFIG as JACKPOT_CONFIG, ДЖЕКПОТ_TIER_ORDER as JACKPOT_TIER_ORDER } from '../engines/jackpotEngine';
import type { FullMonteCarloReport } from '../engines/monteCarloRunner';
import {
  AZTEC_GOLD_PROBABILITY_SPEC,
  CRAZY_MONKEY_PROBABILITY_SPEC,
  VIP_JACKPOT_PROBABILITY_SPEC,
} from '../engines/probabilityConfig';
import { runSimulationViaServerOrLocal } from '../engines/serverRngClient';
import { soundEngine } from '../audio/soundEngine';

export type SandboxLaunchAction =
  | { kind: 'cm_cabinet' }
  | { kind: 'cm_ropes_helmet' }
  | { kind: 'cm_ropes_no_helmet' }
  | { kind: 'cm_super_tablets' }
  | { kind: 'az_cabinet' }
  | { kind: 'az_pyramids' }
  | { kind: 'az_diamond_chamber' }
  | { kind: 'az_drum' }
  | { kind: 'jackpot_tier'; tier: JackpotTier };

interface DemoAndTestHubProps {
  open: boolean;
  sandboxBalance: number;
  realBalance: number;
  onLaunchSandbox: (action: SandboxLaunchAction) => void;
  onResetSandboxBalance: () => void;
  onAddSandboxBalance: (amount: number) => void;
  onClose: () => void;
}

type HubTab = 'demo' | 'audit' | 'simulator';

const AUDIT_SUMMARY_ROWS = [
  {
    game: 'Шалена мавпа',
    hasBonus: 'Так (5 мотузок + каска)',
    worksFull: 'Так (1/3/5/7/9 ліній, кліки + клавіші)',
    hasСуперBonus: 'Так (2 кам’яні таблички «?»)',
    playerChoices: 'Так (мотузки + ліва/права табличка)',
    animationsAudio: 'Так (стрибок, падіння, каска, звук)',
    jackpotStatus: 'Так (один спільний джекпот)',
  },
  {
    game: 'Піраміди',
    hasBonus: 'Так (6 східчастих пірамід + барабан)',
    worksFull: 'Так (до 3 спроб, перехід по Алмазній)',
    hasСуперBonus: 'Так (Алмазна кімната 5×5 + Шаман + Дракон)',
    playerChoices: 'Так (піраміди + блоки на 5 рівнях)',
    animationsAudio: 'Так (шаманський ряд, дракон, кобра, звук)',
    jackpotStatus: 'Так (спільний джекпот)',
  },
  {
    game: 'Спільний джекпот',
    hasBonus: 'Так (один спільний джекпот)',
    worksFull: 'Так (накопичення, розіграш, скидання)',
    hasСуперBonus: 'Надбудова клубу «Дике Полісся»',
    playerChoices: 'Пасивний розіграш після платного спіну',
    animationsAudio: 'Так (дощ монет, фанфари, лічильники)',
    jackpotStatus: 'Так (один пул активний)',
  },
];

export const DemoAndTestHub: React.FC<DemoAndTestHubProps> = ({
  open,
  sandboxBalance,
  realBalance,
  onLaunchSandbox,
  onResetSandboxBalance,
  onAddSandboxBalance,
  onClose,
}) => {
  const [tab, setTab] = useState<HubTab>('demo');
  const [simSpins, setSimSpins] = useState<number>(25_000);
  const [cmLineBet, setCmLineBet] = useState<number>(5); // 5 * 9 = 45 (helmet active)
  const [azLineBet, setAzLineBet] = useState<number>(1); // 1 * 50 = 50
  const [creditAmount, setCreditAmount] = useState<string>('50000');
  const [simLoading, setSimLoading] = useState<boolean>(false);
  const [simReport, setSimReport] = useState<FullMonteCarloReport | null>(null);
  const [simError, setSimError] = useState<string | null>(null);

  if (!open) return null;

  const handleRunSimulation = async () => {
    soundEngine.unlock();
    soundEngine.playUiClick();
    setSimLoading(true);
    setSimError(null);
    try {
      const report = await runSimulationViaServerOrLocal({
        spins: simSpins,
        monkeyLineBet: cmLineBet,
        monkeyLines: 9,
        aztecLineBet: azLineBet,
        aztecLines: 50,
      });
      setSimReport(report);
    } catch (err) {
      setSimError(err instanceof Error ? err.message : 'Помилка виконання симуляції');
    } finally {
      setSimLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-md p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Демонстрація бонусів і тест ймовірностей"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-amber-500/35 bg-[#0b100d] text-stone-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="font-display text-lg sm:text-2xl font-bold text-amber-300">
              Демонстрація бонусів та перевірка ймовірностей
            </h2>
            <p className="mt-0.5 text-xs text-stone-400">
              Ізольована пісочниця: основний баланс ({realBalance.toLocaleString('uk-UA')} грн) та реальний гаманець не змінюються
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити вікно демонстрації"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-stone-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Segmented Navigation + Isolated Sandbox Credit Readout */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-black/30 px-5 py-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-white/[0.04] p-1">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setTab('demo');
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'demo'
                  ? 'bg-amber-400 text-stone-950 shadow-sm'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              <Play className="h-3.5 w-3.5" />
              <span>Інтерактивне демо бонусів</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setTab('audit');
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'audit'
                  ? 'bg-amber-400 text-stone-950 shadow-sm'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Аудит і встановлені шанси</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setTab('simulator');
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'simulator'
                  ? 'bg-amber-400 text-stone-950 shadow-sm'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Тестовий симулятор</span>
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-stone-400">
                Тестовий баланс:{' '}
                <strong className="font-mono-num text-emerald-300">
                  {sandboxBalance.toLocaleString('uk-UA', { maximumFractionDigits: 2 })} грн
                </strong>
              </span>
              <input
                type="number"
                min="1"
                max="100000000"
                step="1"
                inputMode="numeric"
                aria-label="Сума тестових гривень для зарахування"
                value={creditAmount}
                onChange={(event) => setCreditAmount(event.target.value)}
                className="w-28 rounded-md border border-emerald-400/30 bg-black/50 px-2.5 py-1.5 text-xs font-bold text-white outline-none focus:border-emerald-300"
              />
              <button
                type="button"
                disabled={!Number.isSafeInteger(Number(creditAmount)) || Number(creditAmount) <= 0 || Number(creditAmount) > 100000000}
                onClick={() => onAddSandboxBalance(Number(creditAmount))}
                className="inline-flex items-center gap-1 rounded-md border border-emerald-300/40 bg-emerald-500/20 px-3 py-1.5 text-[11px] font-black text-emerald-100 hover:bg-emerald-500/35 disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" /> ДОДАТИ
              </button>
              <button
                type="button"
                onClick={onResetSandboxBalance}
                className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-stone-300 hover:bg-white/10 transition cursor-pointer whitespace-nowrap"
              >
                Скинути до 10 000
              </button>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-6">
          {tab === 'demo' && (
            <div className="space-y-6">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/25 p-4 text-xs sm:text-sm text-emerald-100 leading-relaxed">
                Усі наведені нижче кнопки запускають <strong>справжні ігрові сцени</strong> автоматів Шалена мавпа, Піраміди та Головний джекпот у тестовій пісочниці. Ви можете особисто тягнути мотузки, перевіряти каску, відкривати таблички «?», обирати піраміди, підніматися Алмазною Кімнаткою та переглядати єдиний спільний джекпот — без списання реального балансу і без запису в гаманець.
              </div>

              {/* 1. Шалена мавпа Demo Section */}
              <section className="space-y-3 border-b border-white/10 pb-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-emerald-300">
                    1. Шалена мавпа — інтерактивні бонусні сцени
                  </h3>
                  <span className="text-xs text-stone-400">
                    Реальні анімації мавпи · Звук · Клавіші 1 / 3 / 5 / 7 / 9 або клік
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playUiClick();
                      onLaunchSandbox({ kind: 'cm_cabinet' });
                    }}
                    className="flex flex-col justify-between rounded-xl border border-emerald-300/45 bg-emerald-500/10 p-4 text-left hover:border-emerald-200 hover:bg-emerald-500/20 transition cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-2 font-semibold text-sm text-emerald-200">
                        <Play className="h-4 w-4 text-emerald-300 shrink-0" />
                        <span>Демо автомата (Спіни)</span>
                      </div>
                      <p className="mt-1.5 text-xs text-stone-300 leading-relaxed">
                        Повна гра Шалена мавпа у пісочниці з білим табло виграшу (10 000 тестових грн).
                      </p>
                    </div>
                    <span className="mt-3 text-xs font-semibold text-amber-300">
                      Відкрити автомат →
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playUiClick();
                      onLaunchSandbox({ kind: 'cm_ropes_helmet' });
                    }}
                    className="flex flex-col justify-between rounded-xl border border-emerald-400/35 bg-white/[0.03] p-4 text-left hover:border-emerald-300 hover:bg-emerald-500/10 transition cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-2 font-semibold text-sm text-emerald-200">
                        <Shield className="h-4 w-4 text-amber-300 shrink-0" />
                        <span>5 Мотузок (З каскою · Ставка 45)</span>
                      </div>
                      <p className="mt-1.5 text-xs text-stone-400 leading-relaxed">
                        Повноекранна сцена з 5 мотузками. Каска поглинає перший кокос/цеглу/ковадло. При проходженні всіх 5 — перехід у Супербонус.
                      </p>
                    </div>
                    <span className="mt-3 text-xs font-semibold text-amber-300">
                      Запустити →
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playUiClick();
                      onLaunchSandbox({ kind: 'cm_ropes_no_helmet' });
                    }}
                    className="flex flex-col justify-between rounded-xl border border-white/15 bg-white/[0.03] p-4 text-left hover:border-emerald-300 hover:bg-white/[0.06] transition cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-2 font-semibold text-sm text-stone-100">
                        <Flame className="h-4 w-4 text-rose-400 shrink-0" />
                        <span>5 Мотузок (Без каски · Ставка 9)</span>
                      </div>
                      <p className="mt-1.5 text-xs text-stone-400 leading-relaxed">
                        Демонструє класичну поведінку на низькій ставці: перша перешкода завершує підйом (зі збереженням знайдених бананів).
                      </p>
                    </div>
                    <span className="mt-3 text-xs font-semibold text-amber-300">
                      Запустити →
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playUiClick();
                      onLaunchSandbox({ kind: 'cm_super_tablets' });
                    }}
                    className="flex flex-col justify-between rounded-xl border border-amber-400/40 bg-amber-500/[0.06] p-4 text-left hover:border-amber-300 hover:bg-amber-500/15 transition cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-2 font-semibold text-sm text-amber-300">
                        <Sparkles className="h-4 w-4 text-amber-300 shrink-0" />
                        <span>Супербонус (Дві таблички «?»)</span>
                      </div>
                      <p className="mt-1.5 text-xs text-stone-400 leading-relaxed">
                        Миттєвий вхід у 2-й етап із базовим призом ×12: оберіть ліву (3 ліній) або праву (5 ліній) кам’яну табличку зі Скарбом або Черепом.
                      </p>
                    </div>
                    <span className="mt-3 text-xs font-semibold text-amber-300">
                      Запустити →
                    </span>
                  </button>
                </div>
              </section>

              {/* 2. Піраміди Demo Section */}
              <section className="space-y-3 border-b border-white/10 pb-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-amber-300">
                    2. Піраміди — усі бонусні етапи
                  </h3>
                  <span className="text-xs text-stone-400">
                    6 ступінчастих пірамід · Алмазна кімната 5×5 · Бонусний барабан фріспінів
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playUiClick();
                      onLaunchSandbox({ kind: 'az_cabinet' });
                    }}
                    className="flex flex-col justify-between rounded-xl border border-amber-300/45 bg-amber-500/10 p-4 text-left hover:border-amber-200 hover:bg-amber-500/20 transition cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-2 font-semibold text-sm text-amber-200">
                        <Play className="h-4 w-4 text-amber-300 shrink-0" />
                        <span>Демо автомата (Спіни)</span>
                      </div>
                      <p className="mt-1.5 text-xs text-stone-300 leading-relaxed">
                        Повна гра «Піраміди» у пісочниці з табло «ВИПЛАЧЕНО» (10 000 тестових грн).
                      </p>
                    </div>
                    <span className="mt-3 text-xs font-semibold text-amber-300">
                      Відкрити автомат →
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playUiClick();
                      onLaunchSandbox({ kind: 'az_pyramids' });
                    }}
                    className="flex flex-col justify-between rounded-xl border border-amber-400/35 bg-white/[0.03] p-4 text-left hover:border-amber-300 hover:bg-amber-500/10 transition cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-2 font-semibold text-sm text-amber-200">
                        <Crown className="h-4 w-4 text-amber-300 shrink-0" />
                        <span>Етап 1: Бонус «6 Пірамід»</span>
                      </div>
                      <p className="mt-1.5 text-xs text-stone-400 leading-relaxed">
                        Оберіть до 3 пірамід на подвір’ї храму (Дерев’яна..Алмазна). Відкриття Алмазної піраміди одразу запускає Алмазну Кімнату.
                      </p>
                    </div>
                    <span className="mt-3 text-xs font-semibold text-amber-300">
                      Запустити →
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playUiClick();
                      onLaunchSandbox({ kind: 'az_diamond_chamber' });
                    }}
                    className="flex flex-col justify-between rounded-xl border border-cyan-400/40 bg-cyan-500/[0.06] p-4 text-left hover:border-cyan-300 hover:bg-cyan-500/15 transition cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-2 font-semibold text-sm text-cyan-200">
                        <Gem className="h-4 w-4 text-cyan-300 shrink-0" />
                        <span>Етап 2: Супербонус «Алмазна кімната»</span>
                      </div>
                      <p className="mt-1.5 text-xs text-stone-400 leading-relaxed">
                        Справжня сітка 5×5 кам’яних блоків знизу вгору: Шаман Ацтеків (відкриває весь ряд), Золотий Дракон (×85 на 5-му рівні) та Кобра.
                      </p>
                    </div>
                    <span className="mt-3 text-xs font-semibold text-cyan-300">
                      Запустити →
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playUiClick();
                      onLaunchSandbox({ kind: 'az_drum' });
                    }}
                    className="flex flex-col justify-between rounded-xl border border-white/15 bg-white/[0.03] p-4 text-left hover:border-amber-300 hover:bg-white/[0.06] transition cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-2 font-semibold text-sm text-stone-100">
                        <Sparkles className="h-4 w-4 text-amber-300 shrink-0" />
                        <span>Барабан множників</span>
                      </div>
                      <p className="mt-1.5 text-xs text-stone-400 leading-relaxed">
                        Анімований бонусний барабан, який визначає множник (×2..×5) перед запуском серії фріспінів (в пісочниці).
                      </p>
                    </div>
                    <span className="mt-3 text-xs font-semibold text-amber-300">
                      Запустити →
                    </span>
                  </button>
                </div>
              </section>

              {/* 3. Єдиний спільний джекпот */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-amber-300">
                    3. Єдиний спільний Головний джекпот
                  </h3>
                  <span className="text-xs text-stone-400">
                    Повноекранний виграш · Анімація монет · Фанфари · Без запису в гаманець
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {JACKPOT_TIER_ORDER.map((tier) => {
                    const cfg = JACKPOT_CONFIG[tier];
                    return (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => {
                          soundEngine.unlock();
                          onLaunchSandbox({ kind: 'jackpot_tier', tier });
                        }}
                        className={`flex flex-col items-start justify-between rounded-xl border ${cfg.borderClass} bg-white/[0.03] p-4 text-left hover:bg-white/[0.08] transition cursor-pointer`}
                      >
                        <div>
                          <div className={`text-sm font-black ${cfg.badgeTextClass}`}>
                            {cfg.labelUk}
                          </div>
                          <div className="mt-1 font-mono-num text-base font-bold text-stone-100">
                            {cfg.seedAmount.toLocaleString('uk-UA')} грн
                          </div>
                        </div>
                        <span className="mt-3 text-xs font-semibold text-amber-300">
                          Показати виграш →
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {tab === 'audit' && (
            <div className="space-y-6">
              {/* Honest Feature Audit Table */}
              <div>
                <h3 className="font-display text-base sm:text-lg font-bold text-amber-300 mb-3">
                  Фактичний аудит реалізованих функцій
                </h3>
                <div className="overflow-x-auto rounded-xl border border-white/10">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-white/[0.04] text-stone-300 border-b border-white/10">
                      <tr>
                        <th className="p-3">Автомат / Модуль</th>
                        <th className="p-3">Бонусна гра</th>
                        <th className="p-3">Повна робота</th>
                        <th className="p-3">Супербонус</th>
                        <th className="p-3">Вибори гравця</th>
                        <th className="p-3">Анімації та звук</th>
                        <th className="p-3">джекпот</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10 text-stone-200">
                      {AUDIT_SUMMARY_ROWS.map((row) => (
                        <tr key={row.game}>
                          <td className="p-3 font-semibold text-amber-200">{row.game}</td>
                          <td className="p-3">{row.hasBonus}</td>
                          <td className="p-3">{row.worksFull}</td>
                          <td className="p-3">{row.hasСуперBonus}</td>
                          <td className="p-3">{row.playerChoices}</td>
                          <td className="p-3">{row.animationsAudio}</td>
                          <td className="p-3">{row.jackpotStatus}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Exact Mathematical Probability Tables */}
              <div className="space-y-4">
                <h3 className="font-display text-base sm:text-lg font-bold text-emerald-300">
                  Встановлені математичні ймовірності — Шалена мавпа
                </h3>
                <div className="overflow-x-auto rounded-xl border border-white/10">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-white/[0.04] text-stone-400 border-b border-white/10">
                      <tr>
                        <th className="p-2.5">Подія</th>
                        <th className="p-2.5 font-mono-num">Ймовірність</th>
                        <th className="p-2.5 font-mono-num">Шанс (1 з N)</th>
                        <th className="p-2.5">Правило / Примітка</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {CRAZY_MONKEY_PROBABILITY_SPEC.map((item) => (
                        <tr key={item.key}>
                          <td className="p-2.5 font-medium text-stone-200">{item.labelUk}</td>
                          <td className="p-2.5 font-mono-num text-emerald-300 font-bold">
                            {item.theoreticalPercent}
                          </td>
                          <td className="p-2.5 font-mono-num text-stone-300">
                            {item.theoreticalOdds}
                          </td>
                          <td className="p-2.5 text-stone-400">{item.notesUk}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-display text-base sm:text-lg font-bold text-amber-300">
                  Встановлені математичні ймовірності — Піраміди (Піраміди)
                </h3>
                <div className="overflow-x-auto rounded-xl border border-white/10">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-white/[0.04] text-stone-400 border-b border-white/10">
                      <tr>
                        <th className="p-2.5">Подія</th>
                        <th className="p-2.5 font-mono-num">Ймовірність</th>
                        <th className="p-2.5 font-mono-num">Шанс (1 з N)</th>
                        <th className="p-2.5">Правило / Примітка</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {AZTEC_GOLD_PROBABILITY_SPEC.map((item) => (
                        <tr key={item.key}>
                          <td className="p-2.5 font-medium text-stone-200">{item.labelUk}</td>
                          <td className="p-2.5 font-mono-num text-amber-300 font-bold">
                            {item.theoreticalPercent}
                          </td>
                          <td className="p-2.5 font-mono-num text-stone-300">
                            {item.theoreticalOdds}
                          </td>
                          <td className="p-2.5 text-stone-400">{item.notesUk}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-display text-base sm:text-lg font-bold text-cyan-300">
                  Встановлені математичні ймовірності — один Головний джекпот
                </h3>
                <div className="overflow-x-auto rounded-xl border border-white/10">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-white/[0.04] text-stone-400 border-b border-white/10">
                      <tr>
                        <th className="p-2.5">Рівень</th>
                        <th className="p-2.5 font-mono-num">Шанс за спін (50 грн)</th>
                        <th className="p-2.5 font-mono-num">Середня частота</th>
                        <th className="p-2.5">Узгодженість з RTP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {VIP_JACKPOT_PROBABILITY_SPEC.map((item) => (
                        <tr key={item.key}>
                          <td className="p-2.5 font-medium text-stone-200">{item.labelUk}</td>
                          <td className="p-2.5 font-mono-num text-cyan-300 font-bold">
                            {item.theoreticalPercent}
                          </td>
                          <td className="p-2.5 font-mono-num text-stone-300">
                            {item.theoreticalOdds}
                          </td>
                          <td className="p-2.5 text-stone-400">{item.notesUk}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'simulator' && (
            <div className="space-y-5">
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-amber-300">
                      Масова статистична перевірка (захищений генератор випадкових чисел / моделювання Монте-Карло)
                    </h3>
                    <p className="text-xs text-stone-400 mt-0.5">
                      Перевіряє реальну частоту бонусів, Супербонус, середні виграші та джекпоти без будь-яких змін гаманця.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={simLoading}
                    onClick={handleRunSimulation}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 text-xs sm:text-sm font-black text-stone-950 shadow-lg hover:brightness-110 transition disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <BarChart3 className="h-4 w-4" />
                    <span>
                      {simLoading
                        ? 'Виконується симуляція...'
                        : `Запустити ${simSpins.toLocaleString('uk-UA')} спінів`}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <label className="block space-y-1">
                    <span className="text-stone-400 font-medium">Кількість спінів на кожну гру</span>
                    <select
                      value={simSpins}
                      onChange={(e) => setSimSpins(Number(e.target.value))}
                      className="w-full min-h-[40px] rounded-lg border border-white/15 bg-black/60 px-3 text-stone-100 font-mono-num"
                    >
                      <option value={10000}>10 000 спінів</option>
                      <option value={25000}>25 000 спінів</option>
                      <option value={100000}>100 000 спінів</option>
                      <option value={250000}>250 000 спінів (глибока перевірка)</option>
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="text-stone-400 font-medium">Ставка Шалена мавпа (9 ліній)</span>
                    <select
                      value={cmLineBet}
                      onChange={(e) => setCmLineBet(Number(e.target.value))}
                      className="w-full min-h-[40px] rounded-lg border border-white/15 bg-black/60 px-3 text-stone-100 font-mono-num"
                    >
                      <option value={1}>9 грн (без каски)</option>
                      <option value={2}>18 грн (без каски)</option>
                      <option value={5}>45 грн (каска активна)</option>
                      <option value={20}>180 грн (каска активна)</option>
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="text-stone-400 font-medium">Ставка Піраміди (21 лінія)</span>
                    <select
                      value={azLineBet}
                      onChange={(e) => setAzLineBet(Number(e.target.value))}
                      className="w-full min-h-[40px] rounded-lg border border-white/15 bg-black/60 px-3 text-stone-100 font-mono-num"
                    >
                      <option value={0.2}>10 грн</option>
                      <option value={1}>50 грн</option>
                      <option value={5}>250 грн</option>
                      <option value={10}>500 грн</option>
                    </select>
                  </label>
                </div>

                {simError && (
                  <div className="rounded-lg border border-rose-500/40 bg-rose-950/60 px-3 py-2 text-xs text-rose-200">
                    {simError}
                  </div>
                )}
              </div>

              {simReport && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-400">
                    <span>
                      Джерело ГВЧ:{' '}
                      <strong className="text-emerald-300">
                        {simReport.rngSource === 'server-csprng-seeded-batch'
                          ? 'Серверний захищений серверний генератор'
                          : 'генератор браузера'}
                      </strong>{' '}
                      · Час виконання: <strong className="font-mono-num">{simReport.durationMs} мс</strong>
                    </span>
                    <span className="text-stone-400">{simReport.disclaimerUk}</span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Шалена мавпа Report Card */}
                    <div className="rounded-2xl border border-emerald-500/30 bg-white/[0.02] p-4 space-y-3">
                      <div className="flex items-center justify-between border-b border-white/10 pb-2">
                        <h4 className="font-display text-base font-bold text-emerald-300">
                          Шалена мавпа · Результати тесту
                        </h4>
                        <span className="font-mono-num text-xs text-stone-400">
                          Ставка {simReport.crazyMonkey.totalBetPerSpin} ({simReport.crazyMonkey.helmetActive ? 'з каскою' : 'без каски'})
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 text-xs font-mono-num">
                        <div className="rounded-lg bg-black/40 p-2.5">
                          <div className="font-sans text-stone-400">Обертань</div>
                          <div className="text-base font-bold text-stone-100">
                            {simReport.crazyMonkey.spins.toLocaleString('uk-UA')}
                          </div>
                        </div>
                        <div className="rounded-lg bg-black/40 p-2.5">
                          <div className="font-sans text-stone-400">Спостережуваний RTP</div>
                          <div className="text-base font-bold text-emerald-300">
                            {simReport.crazyMonkey.rtpPercent.toFixed(2)}%
                          </div>
                        </div>
                        <div className="rounded-lg bg-black/40 p-2.5">
                          <div className="font-sans text-stone-400">Запусків бонусу з 5 мотузками</div>
                          <div className="text-sm font-bold text-stone-100">
                            {simReport.crazyMonkey.bonusTriggers.toLocaleString('uk-UA')} (
                            {simReport.crazyMonkey.bonusTriggerPercent.toFixed(3)}%)
                          </div>
                        </div>
                        <div className="rounded-lg bg-black/40 p-2.5">
                          <div className="font-sans text-stone-400">Входів у Супербонус</div>
                          <div className="text-sm font-bold text-amber-300">
                            {simReport.crazyMonkey.superBonusTriggers.toLocaleString('uk-UA')} (
                            {simReport.crazyMonkey.superBonusFromBonusesPercent.toFixed(1)}% від бонусів)
                          </div>
                        </div>
                        <div className="rounded-lg bg-black/40 p-2.5">
                          <div className="font-sans text-stone-400">Середній виграш бонусу</div>
                          <div className="text-sm font-bold text-amber-200">
                            {simReport.crazyMonkey.avgBonusWinCredits.toLocaleString('uk-UA')} грн (×
                            {simReport.crazyMonkey.avgBonusWinMult})
                          </div>
                        </div>
                        <div className="rounded-lg bg-black/40 p-2.5">
                          <div className="font-sans text-stone-400">Таблички «?» (Скарб / Череп)</div>
                          <div className="text-sm font-bold text-stone-200">
                            {simReport.crazyMonkey.superTreasureHits} / {simReport.crazyMonkey.superSkullHits}
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-white/10 pt-2 text-[11px] font-mono-num text-stone-300 flex flex-wrap gap-x-4 gap-y-1">
                        <span>ДЖЕКПОТ: {simReport.crazyMonkey.jackpots.grand.hits} ({simReport.crazyMonkey.jackpots.grand.percent}%)</span>
                      </div>
                    </div>

                    {/* Піраміди Report Card */}
                    <div className="rounded-2xl border border-amber-500/30 bg-white/[0.02] p-4 space-y-3">
                      <div className="flex items-center justify-between border-b border-white/10 pb-2">
                        <h4 className="font-display text-base font-bold text-amber-300">
                          Піраміди · Результати тесту
                        </h4>
                        <span className="font-mono-num text-xs text-stone-400">
                          Ставка {simReport.aztecGold.totalBetPerSpin} (21 лінія)
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 text-xs font-mono-num">
                        <div className="rounded-lg bg-black/40 p-2.5">
                          <div className="font-sans text-stone-400">Обертань</div>
                          <div className="text-base font-bold text-stone-100">
                            {simReport.aztecGold.spins.toLocaleString('uk-UA')}
                          </div>
                        </div>
                        <div className="rounded-lg bg-black/40 p-2.5">
                          <div className="font-sans text-stone-400">Спостережуваний RTP</div>
                          <div className="text-base font-bold text-amber-300">
                            {simReport.aztecGold.rtpPercent.toFixed(2)}%
                          </div>
                        </div>
                        <div className="rounded-lg bg-black/40 p-2.5">
                          <div className="font-sans text-stone-400">Запусків 6 Пірамід</div>
                          <div className="text-sm font-bold text-stone-100">
                            {simReport.aztecGold.pyramidBonusTriggers.toLocaleString('uk-UA')} (
                            {simReport.aztecGold.pyramidBonusPercent.toFixed(3)}%)
                          </div>
                        </div>
                        <div className="rounded-lg bg-black/40 p-2.5">
                          <div className="font-sans text-stone-400">Алмазна кімната (Супер)</div>
                          <div className="text-sm font-bold text-cyan-300">
                            {simReport.aztecGold.diamondSuperTriggers.toLocaleString('uk-UA')} (
                            {simReport.aztecGold.diamondFromPyramidPercent.toFixed(1)}% від пірамід)
                          </div>
                        </div>
                        <div className="rounded-lg bg-black/40 p-2.5">
                          <div className="font-sans text-stone-400">Середній виграш пірамід</div>
                          <div className="text-sm font-bold text-amber-200">
                            {simReport.aztecGold.avgPyramidBonusWinCredits.toLocaleString('uk-UA')} грн (×
                            {simReport.aztecGold.avgPyramidBonusMult})
                          </div>
                        </div>
                        <div className="rounded-lg bg-black/40 p-2.5">
                          <div className="font-sans text-stone-400">Шаман / Дракон / Кобра</div>
                          <div className="text-sm font-bold text-stone-200">
                            {simReport.aztecGold.shamanTriggers} / {simReport.aztecGold.dragonTopHits} /{' '}
                            {simReport.aztecGold.cobraStops}
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-white/10 pt-2 text-[11px] font-mono-num text-stone-300 flex flex-wrap gap-x-4 gap-y-1">
                        <span>JACKPOT: {simReport.aztecGold.jackpots.grand.hits} ({simReport.aztecGold.jackpots.grand.percent}%)</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
