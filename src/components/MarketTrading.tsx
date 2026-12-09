import React, { useMemo, useState } from 'react';
import { Coins, MessageCircle, X, Move, Maximize2, ShoppingBag } from 'lucide-react';
import { ACCESSORIES, BAITS, BOTTOM_RIGS, FEEDERS, FISH_MAP, FLAVORINGS, FLOATS, GEAR_ITEMS, GROUNDBAITS, HOOKS, LINES, LOOT_MAP, REELS, RODS, SINKERS } from '../game/data';
import type { SaveState } from '../game/types';

type Bubble = { id: 'buyer' | 'seller'; x: number; y: number; width: number; height: number; tail: 'left' | 'right' };
type Props = {
  gameState: SaveState;
  onSellFish: (uid: string, finalPrice?: number) => void;
  onSellLoot: (uid: string, finalPrice?: number) => void;
  onSellInventory: (kind: string, itemId: string, finalPrice: number) => void;
  onBuyMarketLoot: (itemId: string, price: number) => void;
  onClose: () => void;
};

const DEFAULT_BUBBLES: Bubble[] = [
  { id: 'buyer', x: 4, y: 17, width: 40, height: 17, tail: 'left' },
  { id: 'seller', x: 56, y: 39, width: 40, height: 17, tail: 'right' },
];
const STORAGE_KEY = 'wild-polissya-market-bubbles-v1';
const BLOCKED_LOOT_IDS = new Set(['loot_amber', 'loot_coin', 'mdx_treasure_map', 'treasure_map']);
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
type StoryChoice = { label: string; next: string };
type StoryNode = { speaker: string; text: string; choices: StoryChoice[] };
type RareOffer = { id: string; name: string; description: string; price: number; itemId: string };
const RARE_OFFERS: RareOffer[] = [
  { id:'watch', name:'Механічний годинник із гравіюванням', description:'Старий кишеньковий годинник. На кришці ініціали П.Л.; походження сумнівне.', price:380, itemId:'loot_pocket_watch' },
  { id:'compass', name:'Латунний польовий компас', description:'Компас у потертій шкіряній коробці. Стрілка реагує на магнітні перешкоди.', price:460, itemId:'loot_brass_compass' },
  { id:'chain', name:'Золотий ланцюжок 585°', description:'Важкий ланцюжок без документів. Продавець нервує й просить не розпитувати.', price:1050, itemId:'loot_gold_chain' },
];
const MARKET_STORIES: Record<string, StoryNode> = {
  board: { speaker: 'Старий Семен', text: 'На базарі язики довші за черги. Але не кожна чутка брехня. Про що хочеш почути?', choices: [{label:'Що нового в місті?',next:'news'},{label:'Про директора, що зникає після обіду',next:'director'},{label:'Про чиновника та його таємну пасію',next:'official'},{label:'Про нічний склад',next:'warehouse'},{label:'Назад до торгівлі',next:'back'}] },
  news: { speaker:'Семен', text:'Учора на вокзалі бачили незнайомий бус без номерів. Водій питав дорогу до старої переправи. А сьогодні зранку хтось скуповував старі годинники й радіодеталі. Місто наче прокинулося не з того боку.', choices:[{label:'Хто питав про переправу?',next:'ferry'},{label:'Хто скуповує речі?',next:'buyer'},{label:'Ще щось чув?',next:'events'},{label:'Повернутися',next:'board'}]},
  director: { speaker:'Тітка Галя', text:'Директор нашого комбінату знову прийшов на роботу під вечір. Кажуть, учора його знайшли сплячим у службовій машині біля кар’єру. А бухгалтерія тим часом шукає три накладні. Чи пов’язані ці речі — ніхто не доведе.', choices:[{label:'Де той кар’єр?',next:'quarry'},{label:'А що з накладними?',next:'papers'},{label:'Може, він просто пиячить?',next:'drunk'},{label:'Назад',next:'board'}]},
  drunk: { speaker:'Тітка Галя', text:'Та хто його зна! Одні кажуть — самогон, інші — нерви. Але сторож чув, як він серед ночі сварився з кимось телефоном і повторював: «Документи мають зникнути». Не лізь без голови.', choices:[{label:'Хто був на другому кінці?',next:'phone'},{label:'Де знайти сторожа?',next:'watchman'},{label:'Назад до чуток',next:'board'}]},
  official: { speaker:'Молодий листоноша', text:'Є одна історія про районного чиновника. Його чорну службову автівку кілька разів бачили біля дачі, де мешкає жінка, що не значиться в жодних офіційних списках. Місцеві вже охрестили її «пані з бузковими фіранками». Та доказів ніхто не має — поки що лише плітки.', choices:[{label:'Де та дача?',next:'dacha'},{label:'Хто ще про це знає?',next:'witness'},{label:'Не хочу лізти в чуже життя',next:'board'}]},
  dacha:{speaker:'Листоноша',text:'За старою водонапірною вежею, біля дороги на ліс. Увечері там горить світло, хоча господиня нібито давно виїхала. Кажуть, у сараї стоїть чужий мотоцикл.',choices:[{label:'Мотоцикл може бути крадений?',next:'stolen'},{label:'Хто може підтвердити?',next:'witness'},{label:'Назад',next:'official'}]},
  witness:{speaker:'Листоноша',text:'Колишній водій чиновника. Звати його Микола. Тепер він ремонтує велосипеди біля вокзалу. Але за язик він просить не гроші, а послугу.',choices:[{label:'Яку послугу?',next:'favor'},{label:'Де його знайти?',next:'station'},{label:'Назад',next:'board'}]},
  favor:{speaker:'Листоноша',text:'Передати конверт без підпису на старий склад. Не відкривати. Микола каже, що це не злочин, але очі в нього неспокійні.',choices:[{label:'Запам’ятаю адресу',next:'warehouse'},{label:'Не беру чужих конвертів',next:'board'}]},
  warehouse:{speaker:'Семен',text:'На старому складі після опівночі буває світло. Там з’являються речі без історії: інструменти, годинники, оптика, іноді військові рації. Один перекупник називає це «товаром, що сам загубився».',choices:[{label:'Хто той перекупник?',next:'buyer'},{label:'Чи можна купити щось цінне?',next:'valuable'},{label:'Чому речі підозрілі?',next:'stolen'},{label:'Назад',next:'board'}]},
  buyer:{speaker:'Семен',text:'Його кличуть Рудий. Приходить не щодня, а коли має гарячий товар. Сьогодні начебто привіз старий польовий бінокль і швейцарський механічний годинник. Каже, що дістав від родича, але серійні номери стерті.',choices:[{label:'Хочу подивитися товар',next:'valuable'},{label:'Звідки речі насправді?',next:'stolen'},{label:'Не купую краденого',next:'board'}]},
  valuable:{speaker:'Рудий',text:'Є річ, що варта уваги: довоєнний польовий бінокль у шкіряному футлярі. Прошу 680 гривень. Ще маю годинник із гравіюванням — за нього хочу 940. Не питаєш, звідки? І правильно.',choices:[{label:'Покажи бінокль',next:'binoculars'},{label:'Розкажи про годинник',next:'watch'},{label:'Показати весь товар Рудого',next:'rare-offers'},{label:'Спершу перевірю походження',next:'stolen'},{label:'Відмовитися',next:'board'}]},
  binoculars:{speaker:'Рудий',text:'Оптика чиста, механізм фокусування тугий, але працює. Можу притримати до наступного базарного дня. Та якщо знайдеш власника — краще поверни. Не все вимірюється гривнями.',choices:[{label:'Запам’ятати пропозицію',next:'board'},{label:'Запитати про походження',next:'stolen'}]},
  watch:{speaker:'Рудий',text:'На кришці ініціали «П.Л.» і дата. Такий годинник міг належати залізничнику або колекціонеру. Я не обіцяю, що він чистий. Подумай, перш ніж брати.',choices:[{label:'Дізнатися про ініціали',next:'papers'},{label:'Не ризикувати',next:'board'}]},
  stolen:{speaker:'Семен',text:'Якщо річ крадена, купівля може втягнути тебе в чужу історію. Шукай власника, перевіряй прикмети, не бери товар лише через низьку ціну. Інколи чесна відмова відкриває кращі двері, ніж швидка угода.',choices:[{label:'Де перевірити знахідку?',next:'police'},{label:'Хочу знати, хто господар',next:'papers'},{label:'Повернутися',next:'board'}]},
  police:{speaker:'Семен',text:'У відділку є черговий, який веде журнал загублених речей. Не називай чужих імен без доказів. Просто опиши предмет і прикмети.',choices:[{label:'Зрозумів',next:'board'},{label:'А якщо річ із лісу?',next:'ferry'}]},
  papers:{speaker:'Бухгалтерка',text:'У накладних фігурує партія інструментів, яку мали списати ще навесні. Частина інструментів зникла до інвентаризації. Якщо побачиш клеймо комбінату — запам’ятай номер.',choices:[{label:'Де шукати клеймо?',next:'quarry'},{label:'Хто мав доступ?',next:'watchman'},{label:'Назад',next:'board'}]},
  quarry:{speaker:'Сторож',text:'Кар’єр за сосновим урочищем. Там стара вагонетка й бетонний вагончик. Після дощу видно свіжі сліди шин. Уночі туди краще не ходити самому.',choices:[{label:'Хто туди їздить?',next:'phone'},{label:'Що в тому вагончику?',next:'ferry'},{label:'Назад',next:'board'}]},
  phone:{speaker:'Сторож',text:'Голос був жіночий, але зв’язок хрипів. Почув лише: «Не вези через міст, там уже питають». Може, йшлося про товар, а може, про щось зовсім інше.',choices:[{label:'Який міст?',next:'ferry'},{label:'Хто міг чути розмову?',next:'watchman'},{label:'Назад',next:'board'}]},
  watchman:{speaker:'Семен',text:'Сторож Петро чергує через день. Любить міцний чай і старі рибальські історії. Якщо не тиснути, розповість більше. Особливо коли згадає нічну зміну.',choices:[{label:'Що він бачив уночі?',next:'quarry'},{label:'Назад до чуток',next:'board'}]},
  ferry:{speaker:'Перевізник',text:'Стара переправа давно офіційно закрита. Але човен там іноді прив’язаний, а на березі знаходять сліди від ящиків. Місцеві кажуть, що хтось возить товар в обхід траси.',choices:[{label:'Коли там бувають?',next:'events'},{label:'Хто перевозить?',next:'buyer'},{label:'Назад',next:'board'}]},
  events:{speaker:'Семен',text:'На базарі все змінюється. У дощ приїздять перекупники, перед святами з’являється дефіцит снастей, а після ярмарку можна знайти рідкісні речі. Слухай людей — вони часто попереджають раніше за оголошення.',choices:[{label:'Що буде найближчим часом?',next:'festival'},{label:'Де шукати рідкісні речі?',next:'valuable'},{label:'Назад',next:'board'}]},
  festival:{speaker:'Семен',text:'За два дні ярмарок. Кажуть, приїде майстер із годинниками та старий мисливець із колекцією оптики. Можливо, хтось виставить на продаж те, чого в міському магазині не знайдеш.',choices:[{label:'Чекатиму ярмарку',next:'board'},{label:'Розкажи ще історію',next:'director'}]},
  station:{speaker:'Семен',text:'Біля вокзалу, у маленькій майстерні з синіми дверима. Після обіду він зазвичай там.',choices:[{label:'Зрозумів',next:'board'}]},
  back:{speaker:'Семен',text:'Ну що, до справи? Прилавок чекає.',choices:[{label:'До торгівлі',next:'back'}]},
};


export const MarketTrading: React.FC<Props> = ({ gameState, onSellFish, onSellLoot, onSellInventory, onBuyMarketLoot, onClose }) => {
  const [editor, setEditor] = useState(false);
  const [bubbles, setBubbles] = useState<Bubble[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Bubble[];
        if (Array.isArray(parsed) && parsed.length === 2 && parsed.every(b => ['buyer','seller'].includes(b.id) && [b.x,b.y,b.width,b.height].every(Number.isFinite))) return parsed;
      }
    } catch { /* use defaults */ }
    return DEFAULT_BUBBLES;
  });
  const [drag, setDrag] = useState<{ id: Bubble['id']; mode: 'move' | 'resize'; x: number; y: number; box: Bubble } | null>(null);
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<{ kind: 'fish' | 'loot' | 'inventory'; uid: string; name: string; price: number; itemKind?: string } | null>(null);
  const [offer, setOffer] = useState(0);
  const [status, setStatus] = useState('');
  const [showGoods, setShowGoods] = useState(false);
  const [storyNode, setStoryNode] = useState<string | null>(null);
  const [showRareOffers, setShowRareOffers] = useState(false);

  const goods = useMemo(() => {
    const fish = gameState.keepnet.filter(f => !f.isMutant).map(f => ({
      kind: 'fish' as const, uid: f.uid, name: FISH_MAP[f.speciesId]?.name ?? f.speciesId,
      detail: `${f.weightKg.toFixed(2)} кг · ${f.lengthCm} см`, price: Math.max(1, f.value), category: 'Улов',
    }));
    const loot = gameState.foundLoot.filter(l => {
      const def = LOOT_MAP[l.itemId];
      if (!def || def.category === 'consumable' || BLOCKED_LOOT_IDS.has(l.itemId)) return false;
      const text = (l.itemId + ' ' + def.name).toLowerCase();
      return !/бурштин|amber|золот(?:а монет|і монети)|gold coin|монет|карт|map|мутант/.test(text);
    }).map(l => ({
      kind: 'loot' as const, uid: l.uid, name: LOOT_MAP[l.itemId]?.name ?? l.itemId,
      detail: 'Знахідка', price: Math.max(1, l.value), category: 'Знахідки',
    }));
    const stock = (kind: string, entries: { id: string; name: string; price: number }[], counts: Record<string, number>) =>
      entries.filter(item => (counts[item.id] ?? 0) > 0 && !BLOCKED_LOOT_IDS.has(item.id) && !/бурштин|amber|монет|карт|map|мутант/i.test(item.id + ' ' + item.name))
        .map(item => ({ kind: 'inventory' as const, uid: item.id, itemKind: kind, name: item.name, detail: `У наявності: ${counts[item.id]}`, price: Math.max(1, Math.round(item.price * 0.5)), category: 'Рюкзак' }));
    const owned = (kind: string, entries: { id: string; name: string; price: number }[], ids: string[], equipped: string[]) =>
      entries.filter(item => ids.includes(item.id) && !equipped.includes(item.id))
        .map(item => ({ kind: 'inventory' as const, uid: item.id, itemKind: kind, name: item.name, detail: 'Спорядження · не встановлено', price: Math.max(1, Math.round(item.price * 0.5)), category: 'Спорядження' }));
    const consumables = Object.entries(gameState.consumableInventory).filter(([id, qty]) => qty > 0 && !BLOCKED_LOOT_IDS.has(id)).flatMap(([id, qty]) => {
      const def = LOOT_MAP[id];
      if (!def || /бурштин|amber|золот(?:а монет|і монети)|gold coin|монет|карт|map|мутант/i.test(id + ' ' + def.name)) return [];
      return [{ kind: 'inventory' as const, uid: id, itemKind: 'consumable', name: def.name, detail: `У наявності: ${qty}`, price: Math.max(1, Math.round(def.sellValue * 0.5)), category: 'Рюкзак' }];
    });
    const stockItems = [
      ...stock('bait', BAITS.map(item => ({ ...item, price: item.pricePerPack })), gameState.baitInventory),
      ...stock('flavoring', FLAVORINGS.map(item => ({ ...item, price: item.pricePerPack })), gameState.flavoringInventory),
      ...stock('groundbait', GROUNDBAITS.map(item => ({ ...item, price: item.pricePerPack })), gameState.groundbaitInventory),
      ...consumables,
    ];
    const gear = [
      ...owned('rod', RODS, gameState.ownedRodIds, [gameState.equippedRodId]),
      ...owned('reel', REELS, gameState.ownedReelIds, [gameState.equippedReelId]),
      ...owned('line', LINES, gameState.ownedLineIds, [gameState.equippedLineId]),
      ...owned('float', FLOATS, gameState.ownedFloatIds, [gameState.equippedFloatId]),
      ...owned('hook', HOOKS, gameState.ownedHookIds, [gameState.equippedHookId]),
      ...owned('sinker', SINKERS, gameState.ownedSinkerIds, [gameState.equippedSinkerId]),
      ...owned('feeder', FEEDERS, gameState.ownedFeederIds, [gameState.equippedFeederId]),
      ...owned('accessory', ACCESSORIES, gameState.ownedAccessoryIds, gameState.equippedAccessoryIds),
      ...owned('bottomRig', BOTTOM_RIGS, gameState.ownedBottomRigIds, [gameState.equippedBottomRigId]),
      ...owned('gear', GEAR_ITEMS, gameState.ownedGearIds, gameState.equippedGearIds),
    ];
    return [...fish, ...loot, ...stockItems, ...gear];
  }, [gameState]);

  const saveBubbles = (next: Bubble[]) => {
    setBubbles(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* local save may be unavailable */ }
  };
  const pointerStart = (id: Bubble['id'], mode: 'move' | 'resize', e: React.PointerEvent<HTMLElement>) => {
    if (!editor) return;
    e.preventDefault(); e.stopPropagation();
    const box = bubbles.find(b => b.id === id);
    if (!box) return;
    setDrag({ id, mode, x: e.clientX, y: e.clientY, box });
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const pointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!editor || !drag) return;
    const dx = (e.clientX - drag.x) / window.innerWidth * 100;
    const dy = (e.clientY - drag.y) / window.innerHeight * 100;
    saveBubbles(bubbles.map(b => {
      if (b.id !== drag.id) return b;
      if (drag.mode === 'move') return { ...b, x: clamp(drag.box.x + dx, 0, 100 - b.width), y: clamp(drag.box.y + dy, 7, 100 - b.height) };
      return { ...b, width: clamp(drag.box.width + dx, 25, 75), height: clamp(drag.box.height + dy, 12, 36) };
    }));
  };

  const startDialogue = () => { setStep(1); setStatus(''); setSelected(null); setShowGoods(false); setStoryNode(null); };
  const advanceStory = (next: string) => { if (next === 'back') { setStoryNode(null); setStep(0); return; } if (next === 'rare-offers') { setShowRareOffers(true); setStoryNode(null); return; } setStoryNode(next); setShowGoods(false); setSelected(null); };
  const chooseGoods = () => { setShowGoods(true); setStatus(''); setStep(2); };
  const chooseItem = (item: typeof goods[number]) => {
    setSelected(item); setOffer(Math.max(1, Math.round(item.price * 0.85))); setStep(3); setShowGoods(false); setStatus('');
  };
  const accept = () => {
    if (!selected || offer <= 0 || offer > selected.price * 1.5) return;
    if (selected.kind === 'fish') onSellFish(selected.uid, offer);
    else if (selected.kind === 'loot') onSellLoot(selected.uid, offer);
    else onSellInventory(selected.itemKind ?? '', selected.uid, offer);
    setStatus(`Домовилися! «${selected.name}» продано за ₴ ${offer}.`);
    setSelected(null); setStep(4);
  };

  const buyerLine = step === 0 ? 'Добридень! Що сьогодні маєте на продаж?' :
    step === 1 ? 'Покажіть, що привезли. Може, щось цікаве знайду.' :
    step === 2 ? 'О, непоганий товар. Скільки хочете?' :
    step === 3 ? `За «${selected?.name ?? 'товар'}» дам ₴ ${offer}. Зійдемося?` :
    'Гарна угода. Заходьте ще!';
  const sellerLine = step === 0 ? 'Підходьте, добрий товар із Полісся!' :
    step === 1 ? 'Є свіжий улов і різні знахідки. Дивіться.' :
    step === 2 ? 'Оберіть товар у списку.' :
    step === 3 ? 'Можемо трохи поторгуватися.' :
    status || 'Дякую за покупку!';

  return (
    <section className="absolute inset-0 z-30 overflow-hidden" aria-label="Торгівля на ринку">
      <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-transparent to-black/75 pointer-events-none" />
      <div className="absolute left-3 top-[max(62px,env(safe-area-inset-top))] z-40 rounded-xl border border-amber-200/30 bg-[#100d08]/85 px-3 py-2 text-amber-50 shadow-xl backdrop-blur">
        <div className="flex items-center gap-2"><ShoppingBag className="h-4 w-4 text-amber-300"/><div><p className="text-[9px] font-black tracking-widest text-amber-200">ТОРГІВЛЯ</p><p className="text-xs font-bold">Ваш прилавок</p></div></div>
      </div>
      <div className="absolute right-3 top-[max(62px,env(safe-area-inset-top))] z-40 flex gap-2">
        <button type="button" onClick={() => { setEditor(v => !v); setDrag(null); }} className="rounded-xl border border-amber-200/35 bg-[#171108]/90 px-3 py-2 text-[10px] font-black text-amber-100 shadow-lg">{editor ? 'Завершити налаштування' : 'Налаштувати хмаринки'}</button>
        <button type="button" onClick={onClose} aria-label="Закрити ринок" className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-black/65 text-white"><X className="h-5 w-5"/></button>
      </div>

      <div className="absolute inset-0 z-20 pointer-events-none" onPointerMove={pointerMove} onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}>
        {bubbles.map(b => <article key={b.id} style={{ left: b.x+'%', top: b.y+'%', width: b.width+'%', minHeight: b.height+'%' }} className={`pointer-events-auto absolute rounded-[22px] border-[3px] border-[#49351f] bg-[linear-gradient(145deg,#fff8e7,#e9d5ad)] p-3 text-[#352719] shadow-[0_8px_28px_rgba(0,0,0,.55),inset_0_0_0_2px_rgba(255,255,255,.7)] ${b.id === 'buyer' ? 'rounded-bl-md' : 'rounded-br-md'}`}>
            <div className="flex items-center gap-2"><MessageCircle className="h-3.5 w-3.5 text-[#986a32]"/><span className="text-[9px] font-black uppercase tracking-widest">{b.id === 'buyer' ? 'Покупець' : 'Ви · продавець'}</span>{editor && <button onPointerDown={e => pointerStart(b.id,'move',e)} className="ml-auto flex items-center gap-1 text-[9px] font-bold text-[#76552e]"><Move className="h-3 w-3"/>Рухати</button>}</div>
            <p className="mt-1.5 text-[clamp(11px,2.7vw,15px)] font-bold leading-snug">{b.id === 'buyer' ? buyerLine : sellerLine}</p>
            {editor && <button onPointerDown={e => pointerStart(b.id,'resize',e)} className="absolute bottom-1 right-1 flex h-7 w-7 touch-none items-center justify-center rounded bg-[#79552c]/15 text-[#694a27]"><Maximize2 className="h-4 w-4"/></button>}
            <span className={`absolute -bottom-[12px] ${b.id === 'buyer' ? 'left-5' : 'right-5'} h-5 w-5 rotate-45 border-b-[3px] border-r-[3px] border-[#49351f] bg-[#ead8b5]`}/>
          </article>)}
      </div>

      <div className="absolute inset-x-0 bottom-0 z-40 px-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-h-[43dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-amber-200/35 bg-[#100e0a]/95 p-3 text-white shadow-[0_-10px_35px_rgba(0,0,0,.6)] backdrop-blur-xl">
          <div className="mb-2 flex items-center justify-between"><p className="text-[10px] font-black tracking-[.18em] text-amber-200">ПРИЛАВОК · РОЗМОВА З ПОКУПЦЕМ</p><span className="flex items-center gap-1 text-xs font-black text-amber-100"><Coins className="h-3.5 w-3.5"/>{gameState.credits} ₴</span></div>
          {editor ? <p className="rounded-lg bg-amber-300/10 p-2 text-[10px] text-amber-100">Перетягни хмаринку за «Рухати», зміни розмір за куток. Позиції збережуться на цьому пристрої.</p> :
            showRareOffers ? <div className="space-y-2">{RARE_OFFERS.map(item => <article key={item.id} className="rounded-xl border border-amber-200/20 bg-white/[.06] p-3"><div className="flex items-start justify-between gap-2"><b className="text-xs text-amber-100">{item.name}</b><b className="shrink-0 text-xs text-amber-300">₴ {item.price}</b></div><p className="my-2 text-[10px] leading-relaxed text-white/65">{item.description}</p><button type="button" disabled={gameState.credits < item.price} onClick={() => { onBuyMarketLoot(item.itemId, item.price); setShowRareOffers(false); setStatus(`Придбано: ${item.name}. Перевір знахідки в рюкзаку.`); setStep(4); }} className="w-full rounded-lg bg-amber-500 px-3 py-2 text-[10px] font-black text-black disabled:opacity-40">{gameState.credits < item.price ? 'Не вистачає грошей' : `Купити за ₴ ${item.price}`}</button></article>)}<button type="button" onClick={() => { setShowRareOffers(false); setStoryNode('valuable'); }} className="w-full rounded-lg border border-white/15 px-3 py-2 text-[10px]">Назад до розмови</button></div> :
            storyNode && MARKET_STORIES[storyNode] ? <div className="space-y-2"><div className="rounded-xl border border-amber-200/20 bg-amber-100/[.07] p-3"><p className="mb-1 text-[9px] font-black uppercase tracking-widest text-amber-200">{MARKET_STORIES[storyNode].speaker}</p><p className="text-xs leading-relaxed text-amber-50">{MARKET_STORIES[storyNode].text}</p></div><div className="grid grid-cols-1 gap-1.5">{MARKET_STORIES[storyNode].choices.map(choice => <button key={choice.label} type="button" onClick={() => advanceStory(choice.next)} className="rounded-lg border border-amber-100/15 bg-white/[.06] px-3 py-2 text-left text-[11px] font-semibold text-white hover:bg-amber-200/10">{choice.label}</button>)}</div></div> :
            showGoods ? <div className="space-y-1.5">{goods.length ? goods.map(item => <button key={item.uid} type="button" onClick={() => chooseItem(item)} className="flex w-full items-center justify-between gap-3 rounded-xl border border-amber-100/15 bg-white/[.06] px-3 py-2 text-left hover:bg-amber-200/10"><span className="min-w-0"><b className="block truncate text-xs">{item.name}</b><small className="text-[10px] text-white/55">{item.category} · {item.detail}</small></span><b className="shrink-0 text-xs text-amber-200">₴ {item.price}</b></button>) : <p className="p-3 text-center text-xs text-white/60">Немає доступного товару. Мутантів, бурштину, карт і золотих монет тут не приймають.</p>}</div> :
            selected ? <div className="space-y-2"><p className="text-xs">Покупець пропонує торг за <b>{selected.name}</b>. Початкова оцінка: ₴ {selected.price}.</p><div className="flex items-center gap-2"><label className="text-[10px] text-white/60" htmlFor="market-offer">Ціна</label><input id="market-offer" type="number" min="1" max={Math.round(selected.price*1.5)} value={offer} onChange={e => setOffer(Number(e.target.value))} className="min-w-0 flex-1 rounded-lg border border-amber-100/25 bg-black/40 px-3 py-2 text-sm font-bold text-amber-100"/></div><div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setOffer(selected.price)} className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-[10px] font-bold">Повна ціна</button><button type="button" onClick={accept} disabled={offer < 1 || offer > selected.price*1.5} className="rounded-lg bg-amber-500 px-3 py-2 text-[10px] font-black text-black disabled:opacity-40">Погодитися · ₴ {offer}</button></div><button type="button" onClick={() => { setSelected(null); setStep(2); setShowGoods(true); }} className="w-full rounded-lg border border-white/15 px-3 py-2 text-[10px]">Інший товар</button></div> :
            <div className="grid grid-cols-2 gap-2">{step === 0 ? <><button type="button" onClick={() => { setStoryNode('board'); setStatus(''); }} className="rounded-xl border border-amber-100/25 bg-white/[.06] px-3 py-3 text-xs font-bold text-amber-50">Чутки, історії й події</button><button type="button" onClick={startDialogue} className="rounded-xl border border-amber-100/25 bg-white/[.06] px-3 py-3 text-xs font-bold text-amber-50">Поговорити з покупцем</button><button type="button" onClick={() => { setShowGoods(true); setStatus(''); setStep(2); setSelected(null); setStoryNode(null); setShowRareOffers(false); }} className="rounded-xl bg-amber-500 px-3 py-3 text-xs font-black text-black">Продати товар ({goods.length})</button></> : <><button type="button" onClick={chooseGoods} className="rounded-xl bg-amber-500 px-3 py-3 text-xs font-black text-black">Продати товар ({goods.length})</button><button type="button" onClick={() => { setStep(0); setStatus(''); setSelected(null); setShowGoods(false); setStoryNode(null); }} className="rounded-xl border border-white/15 px-3 py-3 text-xs font-bold">Завершити розмову</button></>}</div>}
          {!editor && <p className="mt-2 text-[9px] text-white/40">Можна продавати звичайний улов, дозволені знахідки, запаси та неекіпіроване спорядження. Мутантів, бурштин, карти та золоті монети не приймають.</p>}
        </div>
      </div>
    </section>
  );
};
