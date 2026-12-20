import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Clock3, Gem, Hammer, PackageCheck, RefreshCw, X } from 'lucide-react';
import type { AmberFractionId, SaveState } from '../game/types';
import { AMBER_CURRENCY_UAH, AMBER_FRACTION_LABELS, AMBER_MARKET_UAH_PER_KG, AMBER_WORKSHOP_CAPACITY_G, AMBER_WORKSHOP_GRAMS_PER_HOUR, getAmberBatchRawValueUah, getAmberCraftSpec, getAmberFinishedBatchValueUah, getAmberCraftDurationMs, formatAmberCurrency } from '../game/amberEconomy';

type Props = {
  gameState: SaveState;
  onSellRaw: (fraction: AmberFractionId, weightG: number) => boolean;
  onExchangeRaw: (fraction: AmberFractionId, weightG: number) => boolean;
  onStartProduction: (fraction: AmberFractionId, weightG: number) => boolean;
  onCollectProduct: (jobUid: string) => boolean;
  onClose: () => void;
};

const FRACTIONS: AmberFractionId[] = ['minus', 'two', 'five', 'ten', 'twenty', 'fifty', 'hundred', 'large'];
const money = (value: number) => '₴ ' + Math.round(value).toLocaleString('uk-UA');
const number = (value: number) => value.toLocaleString('uk-UA', { maximumFractionDigits: 2 });
const remaining = (end: number, now: number) => {
  const ms = Math.max(0, end - now);
  const hours = Math.floor(ms / 3_600_000);
  const minutes = Math.ceil((ms % 3_600_000) / 60_000);
  return hours > 0 ? `${hours} год ${minutes} хв` : `${minutes} хв`;
};

export const AmberWorkshop: React.FC<Props> = ({ gameState, onSellRaw, onExchangeRaw, onStartProduction, onCollectProduct, onClose }) => {
  const [now, setNow] = useState(Date.now());
  const [notice, setNotice] = useState('');
  const [amounts, setAmounts] = useState<Partial<Record<AmberFractionId, string>>>({});
  const raw = gameState.amberRawFinds ?? [];
  const jobs = gameState.amberWorkshopJobs ?? [];
  const products = gameState.amberProducts ?? [];
  const queuedWeight = jobs.reduce((sum, job) => sum + job.weightG, 0);
  const freeCapacity = Math.max(0, AMBER_WORKSHOP_CAPACITY_G - queuedWeight);
  const grouped = useMemo(() => FRACTIONS.map(fraction => {
    const pieces = raw.filter(piece => piece.fraction === fraction);
    return {
      fraction,
      count: pieces.length,
      weightG: pieces.reduce((sum, piece) => sum + piece.weightG, 0),
      amount: Math.max(0, Number(amounts[fraction] ?? String(Math.min(20, pieces.reduce((sum, piece) => sum + piece.weightG, 0)))) || 0),
    };
  }), [raw, amounts]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  const exchange = (fraction: AmberFractionId, weightG: number) => {
    const quoteUah = getAmberBatchRawValueUah(fraction, weightG);
    if (quoteUah < AMBER_CURRENCY_UAH) {
      setNotice(`Партія коштує лише ${money(quoteUah)}. Мінімум для обміну — ${money(AMBER_CURRENCY_UAH)} (1 Бурштин). Сировина не списана.`);
      return;
    }
    const ok = onExchangeRaw(fraction, weightG);
    setNotice(ok ? `Обміняно ${number(weightG)} г сирцю на валюту «Бурштин».` : 'Недостатньо сирцю цієї фракції для такого обміну.');
  };
  const sell = (fraction: AmberFractionId, weightG: number) => {
    const quoteUah = getAmberBatchRawValueUah(fraction, weightG);
    const ok = onSellRaw(fraction, weightG);
    setNotice(ok ? `Продано ${number(weightG)} г сирцю за ${money(quoteUah)}.` : 'Не вдалося продати: перевір наявну вагу сирцю.');
  };
  const start = (fraction: AmberFractionId, weightG: number) => {
    const ok = onStartProduction(fraction, weightG);
    setNotice(ok ? `Майстер прийняв ${number(weightG)} г сировини. Час розраховано за вагою.` : 'Недостатньо сировини або майстерня заповнена за лімітом ваги.');
  };
  const collect = (jobUid: string) => {
    const ok = onCollectProduct(jobUid);
    setNotice(ok ? 'Готовий виріб додано до рюкзака.' : 'Виріб ще не готовий або замовлення вже забране.');
  };

  return (
    <div className="absolute inset-x-2 bottom-3 top-[104px] z-40 mx-auto flex max-w-3xl flex-col overflow-hidden rounded-2xl border border-amber-200/30 amber-workshop-panel bg-[#100c08]/95 text-amber-50 shadow-2xl backdrop-blur-md sm:inset-x-5 sm:bottom-5 sm:top-24">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-amber-200/15 px-3 py-2.5">
        <div className="min-w-0"><div className="text-[9px] font-bold tracking-[.18em] text-amber-300/70">МАЙСТЕР · РОКИТНЕ</div><h3 className="text-sm font-black">Бурштинова майстерня</h3><p className="dp-explanatory-copy flex items-center gap-1 text-[10px] text-amber-100/60"><img src={`${import.meta.env.BASE_URL}icons/game/48_amber_currency.webp`} alt="" aria-hidden="true" className="h-4 w-4 rounded object-cover" />1 Бурштин = {money(AMBER_CURRENCY_UAH)}</p></div>
        <button type="button" onClick={onClose} aria-label="Закрити майстерню" title="Закрити" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5"><X className="h-5 w-5" /></button>
      </div>
      {notice && <div className="dp-small-action-copy shrink-0 border-b border-amber-200/10 bg-amber-300/10 px-3 py-2 text-[10px] text-amber-100">{notice}</div>}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        <section className="rounded-xl border border-amber-300/20 bg-amber-300/[.06] p-3">
          <div className="flex items-center justify-between gap-2"><b className="dp-section-heading flex items-center gap-2 text-xs"><img src={`${import.meta.env.BASE_URL}icons/game/26_raw_amber.webp`} alt="" aria-hidden="true" className="h-5 w-5 rounded object-cover" /> Обмін сирцю на валюту</b><span className="text-[10px] text-amber-200">Баланс: {formatAmberCurrency(gameState.amberShards ?? 0)} Бурштину</span></div>
          <p className="dp-explanatory-copy mt-1 leading-relaxed text-white/60">Сирець можна продати за гривні за ринковою ціною фракції або обміняти на валюту «Бурштин». Для більшої вартості можна виготовити виріб.</p>
        </section>

        <section className="rounded-xl border border-amber-100/15 bg-black/25 p-3">
          <b className="dp-section-heading flex items-center gap-2 text-[10px] uppercase tracking-wider"><img src={`${import.meta.env.BASE_URL}icons/game/26_raw_amber.webp`} alt="" aria-hidden="true" className="h-5 w-5 rounded object-cover" />Ринкова ставка за кілограм</b>
          <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {FRACTIONS.map(fraction => <div key={fraction} className="rounded-lg bg-white/[.04] px-2 py-1.5">
              <span className="dp-section-heading block text-[9px]">{AMBER_FRACTION_LABELS[fraction]}</span>
              <b className="text-[10px] text-amber-100">{money(AMBER_MARKET_UAH_PER_KG[fraction])}/кг</b>
            </div>)}
          </div>
        </section>

        <section className="space-y-2">
          <div className="flex items-center justify-between"><b className="dp-section-heading text-xs">Сирець у рюкзаку</b><span className="text-[10px] text-white/50">{raw.length.toLocaleString('uk-UA')} камінців · {number(raw.reduce((sum,piece)=>sum+piece.weightG,0))} г</span></div>
          {grouped.every(group => group.count === 0) ? <p className="dp-explanatory-copy rounded-lg border border-white/10 p-4 text-center text-[11px] text-white/50">Сирцю поки немає. Знайди бурштин у «Бурштинових баньках».</p> : grouped.filter(group => group.count > 0).map(group => {
            const fraction = group.fraction;
            const spec = getAmberCraftSpec({ fraction });
            const amount = group.amount;
            const validAmount = amount > 0 && amount <= group.weightG + 0.000001;
            const quote = getAmberBatchRawValueUah(fraction, amount);
            const currency = quote / AMBER_CURRENCY_UAH;
            const canExchange = validAmount && quote >= AMBER_CURRENCY_UAH;
            const productValue = getAmberFinishedBatchValueUah(fraction, amount);
            const duration = getAmberCraftDurationMs(amount);
            return <article key={fraction} className="rounded-xl border border-amber-100/15 bg-black/30 p-2.5">
              <div className="flex items-start justify-between gap-2">
                <div><b className="dp-section-heading text-xs">{AMBER_FRACTION_LABELS[fraction]}</b><p className="dp-explanatory-copy text-[10px] text-white/55">{group.count.toLocaleString('uk-UA')} шт. · {number(group.weightG)} г загалом · {money(AMBER_MARKET_UAH_PER_KG[fraction])}/кг</p></div>
                <b className="text-xs text-amber-200">{money(getAmberBatchRawValueUah(fraction, group.weightG))}</b>
              </div>
              <label className="mt-2 block text-[9px] text-white/55">Вага партії для операції (г)
                <input type="number" min="0.1" max={group.weightG} step="0.1" value={amounts[fraction] ?? String(Math.min(20, group.weightG))} onChange={event => setAmounts(previous => ({ ...previous, [fraction]: event.target.value }))} className="mt-1 min-h-10 w-full rounded-lg border border-amber-200/20 bg-black/50 px-3 text-sm font-bold text-amber-100 outline-none focus:border-amber-300" />
              </label>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button type="button" disabled={!validAmount} onClick={() => sell(fraction, amount)} className="dp-small-action-copy inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-300/40 bg-emerald-400/15 px-2 py-2 text-[10px] font-black text-emerald-100 disabled:opacity-40"><img src={`${import.meta.env.BASE_URL}icons/game/39_sell.webp`} alt="" aria-hidden="true" className="h-4 w-4 rounded object-cover" />Продати сирець · {money(quote)}</button>
                <button type="button" disabled={!canExchange} onClick={() => exchange(fraction, amount)} className="dp-small-action-copy inline-flex items-center justify-center gap-1 rounded-lg bg-amber-400 px-2 py-2 text-[10px] font-black text-black disabled:opacity-40"><img src={`${import.meta.env.BASE_URL}icons/game/48_amber_currency.webp`} alt="" aria-hidden="true" className="h-4 w-4 rounded object-cover" />Обміняти · +{formatAmberCurrency(currency)}</button>
                <button type="button" disabled={!validAmount || amount > freeCapacity} onClick={() => start(fraction, amount)} className="dp-small-action-copy inline-flex items-center justify-center gap-1 rounded-lg border border-amber-200/30 bg-amber-100/10 px-2 py-2 text-[10px] font-black text-amber-100 disabled:opacity-40"><img src={`${import.meta.env.BASE_URL}icons/game/27_amber_craft.webp`} alt="" aria-hidden="true" className="h-4 w-4 rounded object-cover" />Виготовити</button>
              </div>
              <p className="dp-explanatory-copy mt-1 text-[9px] text-white/45">Виріб: {spec.name} · орієнтовно {money(productValue)} · робота {remaining(now + duration, now)} (20 г/год)</p>
              {validAmount && quote < AMBER_CURRENCY_UAH && <p className="dp-explanatory-copy mt-1 text-[9px] text-amber-200/80">Для обміну потрібно не менше {money(AMBER_CURRENCY_UAH)} (1 Бурштин). Ця партія: {money(quote)}.</p>}
              {amount > freeCapacity && <p className="dp-explanatory-copy mt-1 text-[9px] text-rose-300">Перевищено вільну місткість майстерні: залишилось {number(freeCapacity)} г.</p>}
            </article>;
          })}
        </section>

        <section className="space-y-2">
          <div className="flex items-center justify-between"><b className="dp-section-heading flex items-center gap-2 text-xs"><Hammer className="h-4 w-4 text-amber-300" /> Виробництво майстра</b><span className="text-[10px] text-white/50">{number(queuedWeight)}/{AMBER_WORKSHOP_CAPACITY_G} г зайнято</span></div>
          <p className="dp-explanatory-copy text-white/55">Майстер приймає до {AMBER_WORKSHOP_CAPACITY_G} г одночасно з урахуванням черги, тож можна замовити великий камінь понад 100 г. Кожні {AMBER_WORKSHOP_GRAMS_PER_HOUR} г обробляються одну годину: великі унікальні вироби потребують багато часу. Час і черга зберігаються, навіть коли гра закрита.</p>
          {jobs.length === 0 ? <p className="dp-explanatory-copy rounded-lg border border-white/10 p-3 text-center text-[10px] text-white/45">Замовлень немає.</p> : jobs.slice().sort((a,b)=>a.startedAt-b.startedAt).map(job => {
            const waiting = now < job.startedAt;
            const done = now >= job.completesAt;
            return <article key={job.uid} className="rounded-xl border border-amber-200/20 bg-black/35 p-3">
              <div className="flex items-start justify-between gap-2"><div><b className="dp-section-heading text-xs">{job.productName}</b><p className="dp-explanatory-copy mt-0.5 text-[10px] text-white/55">{AMBER_FRACTION_LABELS[job.fraction]} · партія {number(job.weightG)} г</p></div><span className="shrink-0 rounded-md bg-amber-300/10 px-2 py-1 text-[9px] font-bold text-amber-200">{done ? 'Готово' : waiting ? 'У черзі' : 'В роботі'}</span></div>
              <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-white/60"><span className="flex items-center gap-1"><Clock3 className="h-3 w-3" />{done ? 'Можна забирати' : waiting ? `Старт через ${remaining(job.startedAt,now)}` : `Залишилось ${remaining(job.completesAt,now)}`}</span><b className="text-amber-200">{money(job.productValueUah)}</b></div>
              {done && <button type="button" onClick={() => collect(job.uid)} className="dp-small-action-copy mt-2 w-full rounded-lg bg-emerald-400 px-3 py-2 text-[10px] font-black text-black"><PackageCheck className="mr-1 inline h-3 w-3" /> Забрати до рюкзака</button>}
            </article>;
          })}
        </section>

        <section className="rounded-xl border border-white/10 bg-white/[.03] p-3">
          <b className="dp-section-heading flex items-center gap-2 text-xs"><RefreshCw className="h-3.5 w-3.5" /> Готові вироби</b>
          <p className="dp-explanatory-copy mt-1 text-white/55">У рюкзаку: {products.length} шт. Їх продають за гривні на центральному базарі. В обмін на валюту «Бурштин» готові вироби не приймаються.</p>
        </section>
      </div>
    </div>
  );
};
