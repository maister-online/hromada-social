import React, { useEffect, useState } from 'react';
import { ArrowLeft, Clock3, Gem, Hammer, PackageCheck, RefreshCw } from 'lucide-react';
import type { AmberPiece, SaveState } from '../game/types';
import { AMBER_MARKET_UAH_PER_KG } from '../game/amberEconomy';
import { AMBER_CURRENCY_UAH, AMBER_FRACTION_LABELS, getAmberCurrencyValue, getAmberCraftSpec, getAmberFinishedValueUah, getAmberRawValueUah, formatAmberCurrency } from '../game/amberEconomy';

type Props = {
  gameState: SaveState;
  onExchangeRaw: (pieceUid: string) => boolean;
  onStartProduction: (pieceUid: string) => boolean;
  onCollectProduct: (jobUid: string) => boolean;
  onClose: () => void;
};

const money = (value: number) => '₴ ' + Math.round(value).toLocaleString('uk-UA');
const remaining = (end: number, now: number) => {
  const ms = Math.max(0, end - now);
  const hours = Math.floor(ms / 3_600_000);
  const minutes = Math.ceil((ms % 3_600_000) / 60_000);
  return hours > 0 ? `${hours} год ${minutes} хв` : `${minutes} хв`;
};

export const AmberWorkshop: React.FC<Props> = ({ gameState, onExchangeRaw, onStartProduction, onCollectProduct, onClose }) => {
  const [now, setNow] = useState(Date.now());
  const [notice, setNotice] = useState('');
  const [confirmExchangeUid, setConfirmExchangeUid] = useState<string | null>(null);
  const raw = gameState.amberRawFinds ?? [];
  const jobs = gameState.amberWorkshopJobs ?? [];
  const products = gameState.amberProducts ?? [];
  const queuedPieceIds = new Set(jobs.map(job => job.sourcePieceUid));

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  const exchange = (piece: AmberPiece) => {
    const ok = onExchangeRaw(piece.uid);
    setConfirmExchangeUid(null);
    setNotice(ok ? `Сирець обміняно. Нараховано ${formatAmberCurrency(getAmberCurrencyValue(piece))} Бурштину.` : 'Не вдалося обміняти камінець. Онови дані та спробуй ще раз.');
  };
  const start = (piece: AmberPiece) => {
    const ok = onStartProduction(piece.uid);
    setNotice(ok ? 'Майстер прийняв камінець у роботу. Замовлення збережене.' : 'Майстерня зайнята або камінець уже використано.');
  };
  const collect = (jobUid: string) => {
    const ok = onCollectProduct(jobUid);
    setNotice(ok ? 'Готовий виріб додано до рюкзака.' : 'Виріб ще не готовий або замовлення вже забране.');
  };

  return (
    <div className="absolute inset-x-2 bottom-3 top-[104px] z-40 mx-auto flex max-w-3xl flex-col overflow-hidden rounded-2xl border border-amber-200/30 bg-[#100c08]/95 text-amber-50 shadow-2xl backdrop-blur-md sm:inset-x-5 sm:bottom-5 sm:top-24">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-amber-200/15 px-3 py-2.5">
        <div className="min-w-0"><div className="text-[9px] font-bold tracking-[.18em] text-amber-300/70">МАЙСТЕР · РОКИТНЕ</div><h3 className="text-sm font-black">Бурштинова майстерня</h3><p className="text-[10px] text-amber-100/60">1 Бурштин = {money(AMBER_CURRENCY_UAH)}</p></div>
        <button type="button" onClick={onClose} aria-label="Закрити майстерню" className="rounded-lg border border-white/15 p-2"><ArrowLeft className="h-4 w-4" /></button>
      </div>
      {notice && <div className="shrink-0 border-b border-amber-200/10 bg-amber-300/10 px-3 py-2 text-[10px] text-amber-100">{notice}</div>}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        <section className="rounded-xl border border-amber-300/20 bg-amber-300/[.06] p-3">
          <div className="flex items-center justify-between gap-2"><b className="flex items-center gap-2 text-xs"><Gem className="h-4 w-4 text-amber-300" /> Обмін сирцю на валюту</b><span className="text-[10px] text-amber-200">Баланс: {formatAmberCurrency(gameState.amberShards ?? 0)} Бурштину</span></div>
          <p className="mt-1 text-[10px] leading-relaxed text-white/60">Майстер купує тільки фізичний сирець. Готові прикраси та вироби на валюту «Бурштин» не обмінюються.</p>
        </section>

        <section className="rounded-xl border border-amber-100/15 bg-black/25 p-3">
          <b className="text-[10px] uppercase tracking-wider text-amber-200">Ринкова ставка за кілограм</b>
          <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {Object.entries(AMBER_MARKET_UAH_PER_KG).map(([fraction, rate]) => (
              <div key={fraction} className="rounded-lg bg-white/[.04] px-2 py-1.5">
                <span className="block text-[9px] text-white/55">{AMBER_FRACTION_LABELS[fraction as keyof typeof AMBER_FRACTION_LABELS]}</span>
                <b className="text-[10px] text-amber-100">{money(rate)}/кг</b>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-2">
          <div className="flex items-center justify-between"><b className="text-xs">Сирець у рюкзаку</b><span className="text-[10px] text-white/50">{raw.length} камінців</span></div>
          {raw.length === 0 ? <p className="rounded-lg border border-white/10 p-4 text-center text-[11px] text-white/50">Сирцю поки немає. Знайди бурштин у «Бурштинових баньках».</p> : raw.slice().sort((a,b)=>b.weightG-a.weightG).map(piece => {
            const spec = getAmberCraftSpec(piece);
            const quote = getAmberRawValueUah(piece);
            return <article key={piece.uid} className="rounded-xl border border-amber-100/15 bg-black/30 p-2.5">
              <div className="flex items-start justify-between gap-2"><div><b className="text-xs">{AMBER_FRACTION_LABELS[piece.fraction]}</b><p className="text-[10px] text-white/55">{piece.weightG.toFixed(2)} г · {money(AMBER_MARKET_UAH_PER_KG[piece.fraction])}/кг</p></div><b className="text-xs text-amber-200">{money(quote)}</b></div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button type="button" disabled={queuedPieceIds.has(piece.uid)} onClick={() => setConfirmExchangeUid(piece.uid)} className="rounded-lg bg-amber-400 px-2 py-2 text-[10px] font-black text-black disabled:opacity-40">Обміняти · +{formatAmberCurrency(getAmberCurrencyValue(piece))}</button>
                <button type="button" disabled={jobs.length >= 2 || queuedPieceIds.has(piece.uid)} onClick={() => start(piece)} className="rounded-lg border border-amber-200/30 bg-amber-100/10 px-2 py-2 text-[10px] font-black text-amber-100 disabled:opacity-40"><Hammer className="mr-1 inline h-3 w-3" /> Виготовити</button>
              </div>
              <p className="mt-1 text-[9px] text-white/45">Майстер зробить: {spec.name} · орієнтовна ціна виробу {money(getAmberFinishedValueUah(piece))}</p>
              {confirmExchangeUid === piece.uid && <div className="mt-2 rounded-lg border border-amber-300/30 bg-amber-300/10 p-2">
                <p className="text-[10px] text-amber-100">Підтвердити передачу цього сирцю майстру? Камінець буде вилучено з рюкзака, а нарахування становитиме {formatAmberCurrency(getAmberCurrencyValue(piece))} Бурштину ({money(AMBER_CURRENCY_UAH)} за 1 одиницю валюти).</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => exchange(piece)} className="rounded-lg bg-amber-400 px-2 py-2 text-[10px] font-black text-black">Так, обміняти</button>
                  <button type="button" onClick={() => setConfirmExchangeUid(null)} className="rounded-lg border border-white/20 px-2 py-2 text-[10px] font-bold">Скасувати</button>
                </div>
              </div>}
            </article>;
          })}
        </section>

        <section className="space-y-2">
          <div className="flex items-center justify-between"><b className="flex items-center gap-2 text-xs"><Hammer className="h-4 w-4 text-amber-300" /> Виробництво майстра</b><span className="text-[10px] text-white/50">{jobs.length}/2 місця</span></div>
          <p className="text-[10px] text-white/55">Майстер виконує одне замовлення й тримає лише одне наступне в черзі. Час і черга зберігаються, навіть коли гра закрита.</p>
          {jobs.length === 0 ? <p className="rounded-lg border border-white/10 p-3 text-center text-[10px] text-white/45">Замовлень немає.</p> : jobs.slice().sort((a,b)=>a.startedAt-b.startedAt).map(job => {
            const waiting = now < job.startedAt;
            const done = now >= job.completesAt;
            return <article key={job.uid} className="rounded-xl border border-amber-200/20 bg-black/35 p-3">
              <div className="flex items-start justify-between gap-2"><div><b className="text-xs">{job.productName}</b><p className="mt-0.5 text-[10px] text-white/55">{AMBER_FRACTION_LABELS[job.fraction]} · {job.weightG.toFixed(2)} г</p></div><span className="shrink-0 rounded-md bg-amber-300/10 px-2 py-1 text-[9px] font-bold text-amber-200">{done ? 'Готово' : waiting ? 'У черзі' : 'В роботі'}</span></div>
              <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-white/60"><span className="flex items-center gap-1"><Clock3 className="h-3 w-3" />{done ? 'Можна забирати' : waiting ? `Старт через ${remaining(job.startedAt,now)}` : `Залишилось ${remaining(job.completesAt,now)}`}</span><b className="text-amber-200">{money(job.productValueUah)}</b></div>
              {done && <button type="button" onClick={() => collect(job.uid)} className="mt-2 w-full rounded-lg bg-emerald-400 px-3 py-2 text-[10px] font-black text-black"><PackageCheck className="mr-1 inline h-3 w-3" /> Забрати до рюкзака</button>}
            </article>;
          })}
        </section>

        <section className="rounded-xl border border-white/10 bg-white/[.03] p-3">
          <b className="flex items-center gap-2 text-xs"><RefreshCw className="h-3.5 w-3.5" /> Готові вироби</b>
          <p className="mt-1 text-[10px] text-white/55">У рюкзаку: {products.length} шт. Їх продають за гривні на центральному базарі. В обмін на валюту «Бурштин» готові вироби не приймаються.</p>
        </section>
      </div>
    </div>
  );
};
