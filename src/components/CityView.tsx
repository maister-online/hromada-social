import React, { useEffect, useRef, useState } from 'react';
import { CityChat } from '../online/CityChat';
import { GameClub } from './GameClub';
import { MarketTrading } from './MarketTrading';
import { UniversalStore } from './UniversalStore';
import { AmberWorkshop } from './AmberWorkshop';
import type { SaveState } from '../game/types';
import { AMBER_CURRENCY_UAH } from '../game/amberEconomy';
import { LOOT_MAP } from '../game/data';
import { getAmberPawnshopStory, getPawnshopStory } from '../game/pawnshopStories';
import { getPawnshopOfferPrice } from '../game/pawnshopPricing';
import { getRestaurantDayKey, getRestaurantTasks, getRestaurantTaskMatches } from '../game/restaurantTasks';
import { MapPin, X } from 'lucide-react';

type PlaceId =
  | 'market' | 'shop' | 'trade' | 'amber' | 'cafe' | 'warehouse'
  | 'hospital' | 'police' | 'railway' | 'restaurant' | 'gameclub';

type CafeDialogue = { id: number; name: string; text: string; x: number; y: number; width: number; height: number };
type CafeDrag = { id: number; mode: 'move' | 'resize'; startX: number; startY: number; startLeft: number; startTop: number; startWidth: number; startHeight: number };
type RestaurantPanel = { id: number; title: string; content: string; x: number; y: number; width: number; height: number };
const DEFAULT_RESTAURANT_PANELS: RestaurantPanel[] = [
  { id: 1, title: 'Щоденні замовлення', content: 'Щодня ресторан і колекціонер шукають різну здобич Полісся.', x: 3, y: 62, width: 45, height: 30 },
  { id: 2, title: 'Завдання на вилов', content: 'Окремі рибальські випробування з оплатою та досвідом за здачу улову.', x: 52, y: 62, width: 45, height: 30 },
];

const DEFAULT_CAFE_DIALOGUES: CafeDialogue[] = [
  { id: 1, name: '', text: '', x: 3, y: 64, width: 44, height: 25 },
  { id: 2, name: '', text: '', x: 53, y: 64, width: 44, height: 25 },
];

type CityPlace = {
  id: PlaceId;
  title: string;
  subtitle: string;
  description: string;
  x: number;
  y: number;
  size: number;
};

const CAFE_IMAGE_URL = `${import.meta.env.BASE_URL}assets/city/Cafe_interior_with_seller_and_41fdc465_2K.jpg`;
const RESTAURANT_IMAGE_URL = `${import.meta.env.BASE_URL}assets/city/Two_men_inside_restaurant_interior_2d591076_2K.jpg`;
const MARKET_IMAGE_URL = `${import.meta.env.BASE_URL}assets/city/markup_1000004758~2.jpg`;
const UNIVERSAL_STORE_IMAGE_URL = `${import.meta.env.BASE_URL}assets/city/UniversalStore.jpg`;
const POLICE_IMAGE_URL = `${import.meta.env.BASE_URL}assets/city/police-station.jpg`;
const RAILWAY_IMAGE_URL = `${import.meta.env.BASE_URL}assets/city/Створити_сталкерську_атмосферу_к…_6c0fdb45_2K.jpg`;
const TRADE_IMAGE_URL = `${import.meta.env.BASE_URL}assets/city/Прибери_магічні_речі_Сталкер_атм…_13a2776d_2K.jpg`;
const WAREHOUSE_IMAGE_URL = `${import.meta.env.BASE_URL}assets/city/Old_industrial_warehouse_with_eq…_1a84f008_2K.jpg`;
const AMBER_WORKSHOP_IMAGE_URL = `${import.meta.env.BASE_URL}assets/city/Master_carving_amber_in_workshop_63564050_2K.jpg`;
const HOSPITAL_IMAGE_URL = `${import.meta.env.BASE_URL}assets/hospital/file_00000000e0bc8210be7857438511370d.png`;
const CITY_IMAGE_URL = `${import.meta.env.BASE_URL}assets/city/Зроби_мега_різкість_9392a4f5_2K.jpg`;
const DEFAULT_PLACES: CityPlace[] = [
  { id: 'market', title: 'Центральний ринок', subtitle: 'Торгівля та продукти', description: 'Міський ринок Рокитного — місце зустрічі місцевих торговців і мандрівників.', x: 45.19, y: 59.05, size: 0.8 },
  { id: 'shop', title: 'Універсальний магазин', subtitle: 'Спорядження та товари', description: 'Магазин повсякденних товарів і спорядження для подорожей Поліссям.', x: 88.89, y: 43.91, size: 0.75 },
  { id: 'trade', title: 'Обмінник і ломбард', subtitle: 'Валюта та цінні речі', description: 'Тут можна буде обмінювати ігрові валюти, оцінювати та продавати знайдені цінності.', x: 91.11, y: 53.73, size: 0.6 },
  { id: 'amber', title: 'Бурштинова майстерня', subtitle: 'Обробка та оцінка', description: 'Майстерня поліських бурштинарів для роботи зі знайденим бурштином.', x: 94.63, y: 23.96, size: 1 },
  { id: 'cafe', title: 'Кафе', subtitle: 'Їжа, відпочинок і чутки', description: 'Місце, де можна перепочити, поїсти та почути новини від місцевих.', x: 16.57, y: 57.64, size: 1 },
  { id: 'warehouse', title: 'Старий склад', subtitle: 'Схованки та таємні угоди', description: 'Покинутий склад на околиці міста. Тут можуть ховатися тайники та секретні персонажі.', x: 84.54, y: 34.59, size: 1.05 },
  { id: 'hospital', title: 'Міська лікарня', subtitle: 'Медицина та відновлення', description: 'Міська лікарня Рокитного. Тут персонаж зможе отримати медичну допомогу та відновити сили.', x: 61.57, y: 87.12, size: 1 },
  { id: 'police', title: 'Поліцейський відділок', subtitle: 'Порядок і звернення', description: 'Відділок поліції міста. Тут можна буде повідомити про подію та отримати службові завдання.', x: 39.35, y: 81.55, size: 0.75 },
  { id: 'railway', title: 'Залізничний вокзал', subtitle: 'Подорожі та транспорт', description: 'Міський залізничний вокзал — пункт відправлення до інших населених пунктів і локацій гри.', x: 68.98, y: 54.74, size: 0.8 },
  { id: 'restaurant', title: 'Ресторан', subtitle: 'Страви та замовлення', description: 'Міський ресторан, де персонаж зможе замовляти страви, харчуватися та відпочивати.', x: 65.09, y: 66.32, size: 1 },
  { id: 'gameclub', title: 'Ігровий клуб', subtitle: 'Онлайн-мініігри', description: 'Ігровий клуб із розважальними автоматами та онлайн-мінііграми. Для участі використовуються лише віртуальні ігрові гроші.', x: 30.56, y: 44.66, size: 0.9 },
];

interface CityViewProps {
  userId: string;
  playerName: string;
  playerAvatar: string;
  credits: number;
  goldCoins: number;
  amberShards: number;
  onBack: () => void;
  onChangeCredits: (delta: number) => void;
  onCompleteRestaurantTask: (taskId: string) => void;
  gameState: SaveState;
  onSellMarketFish: (uid: string, finalPrice?: number) => boolean;
  onSellMarketWildlife: (uid: string, finalPrice: number) => boolean;
  onSellMarketLoot: (uid: string, finalPrice?: number) => boolean;
  onSellPawnshopLoot: (uid: string) => boolean;
  onSellMarketInventory: (kind: string, itemId: string, finalPrice: number, quantity?: number) => boolean;
  onSellAmberProduct: (uid: string, finalPrice: number) => boolean;
  onSellAmberRaw: (fraction: import('../game/types').AmberFractionId, weightG: number) => boolean;
  onExchangeAmberRaw: (fraction: import('../game/types').AmberFractionId, weightG: number) => boolean;
  onStartAmberProduction: (fraction: import('../game/types').AmberFractionId, weightG: number) => boolean;
  onCollectAmberProduct: (jobUid: string) => boolean;
  onSellAllMarketGoods: () => boolean;
  onBuyMarketLoot: (itemId: string, price: number) => boolean;
  onUpdateThiefDailyStock: (date: string, stock: { itemId: string; price: number }[]) => void;
  onBuyVehicle: (vehicleId: string) => boolean;
  onBuyRod: (id: string) => void;
  onBuyReel: (id: string) => void;
  onBuyLine: (id: string) => void;
  onBuyFloat: (id: string) => void;
  onBuyFeeder: (id: string) => void;
  onBuyHook: (id: string) => void;
  onBuySinker: (id: string) => void;
  onBuyBottomRig: (id: string) => void;
  onBuyGear: (id: string) => void;
  onBuyPremiumGear: (id: string) => void;
  onBuyBait: (id: string) => void;
  onBuyFlavoring: (id: string) => void;
  onBuyGroundbait: (id: string) => void;
  onBuyConsumable: (id: string) => void;
}

export const CityView: React.FC<CityViewProps> = ({ userId, playerName, playerAvatar, credits, goldCoins, amberShards, onChangeCredits, gameState, onCompleteRestaurantTask, onSellMarketFish, onSellMarketWildlife, onSellMarketLoot, onSellPawnshopLoot, onSellMarketInventory, onSellAmberProduct, onSellAmberRaw, onExchangeAmberRaw, onStartAmberProduction, onCollectAmberProduct, onSellAllMarketGoods, onBuyMarketLoot, onUpdateThiefDailyStock, onBuyVehicle, onBuyRod, onBuyReel, onBuyLine, onBuyFloat, onBuyFeeder, onBuyHook, onBuySinker, onBuyBottomRig, onBuyGear, onBuyPremiumGear, onBuyBait, onBuyFlavoring, onBuyGroundbait, onBuyConsumable }) => {
  const [activeId, setActiveId] = useState<PlaceId | null>(null);
  const [expandedPawnshopStoryUid, setExpandedPawnshopStoryUid] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const [cafeImageFailed, setCafeImageFailed] = useState(false);
  const [restaurantImageFailed, setRestaurantImageFailed] = useState(false);
  const [marketImageFailed, setMarketImageFailed] = useState(false);
  const [storeImageFailed, setStoreImageFailed] = useState(false);
  const [policeImageFailed, setPoliceImageFailed] = useState(false);
  const [railwayImageFailed, setRailwayImageFailed] = useState(false);
  const [tradeImageFailed, setTradeImageFailed] = useState(false);
  const [warehouseImageFailed, setWarehouseImageFailed] = useState(false);
  const [amberWorkshopImageFailed, setAmberWorkshopImageFailed] = useState(false);
  const [hospitalImageFailed, setHospitalImageFailed] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [places, setPlaces] = useState<CityPlace[]>(() => DEFAULT_PLACES.map((place) => ({ ...place })));
  const [draggingId, setDraggingId] = useState<PlaceId | null>(null);
  const mapRef = useRef<HTMLElement | null>(null);
  const activePlace = places.find((place) => place.id === activeId);
  const [cafeEditorOpen, setCafeEditorOpen] = useState(false);
  const [restaurantEditorOpen, setRestaurantEditorOpen] = useState(false);
  const [restaurantPanels, setRestaurantPanels] = useState<RestaurantPanel[]>(() => {
    try {
      const saved = localStorage.getItem('wild-polissia-restaurant-panels-v1');
      if (!saved) return DEFAULT_RESTAURANT_PANELS;
      const parsed: unknown = JSON.parse(saved);
      return Array.isArray(parsed) && parsed.length === 2 && parsed.every((item) => item && typeof item === 'object' && typeof item.id === 'number' && typeof item.title === 'string' && typeof item.content === 'string' && [item.x, item.y, item.width, item.height].every((value) => typeof value === 'number' && Number.isFinite(value))) ? (parsed as RestaurantPanel[]).map((item) => ({ ...item, content: item.content === 'Тут з’являтимуться щоденні замовлення ресторану.' ? DEFAULT_RESTAURANT_PANELS[0].content : item.content === 'Тут будуть завдання на вилов риби та іншої здобичі.' ? DEFAULT_RESTAURANT_PANELS[1].content : item.content })) : DEFAULT_RESTAURANT_PANELS;
    } catch { return DEFAULT_RESTAURANT_PANELS; }
  });
  const restaurantDragRef = useRef<CafeDrag | null>(null);
  useEffect(() => { try { localStorage.setItem('wild-polissia-restaurant-panels-v1', JSON.stringify(restaurantPanels)); } catch { /* storage may be unavailable */ } }, [restaurantPanels]);
  const startRestaurantPanelInteraction = (id: number, mode: 'move' | 'resize', event: React.PointerEvent<HTMLElement>) => {
    if (!restaurantEditorOpen) return;
    event.preventDefault(); event.stopPropagation();
    const panel = restaurantPanels.find((item) => item.id === id); if (!panel) return;
    restaurantDragRef.current = { id, mode, startX: event.clientX, startY: event.clientY, startLeft: panel.x, startTop: panel.y, startWidth: panel.width, startHeight: panel.height };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveRestaurantPanelInteraction = (event: React.PointerEvent<HTMLElement>) => {
    const drag = restaurantDragRef.current; if (!restaurantEditorOpen || !drag) return;
    const dx = (event.clientX - drag.startX) / window.innerWidth * 100; const dy = (event.clientY - drag.startY) / window.innerHeight * 100;
    setRestaurantPanels((current) => current.map((panel) => {
      if (panel.id !== drag.id) return panel;
      if (drag.mode === 'move') return { ...panel, x: Math.max(0, Math.min(100 - panel.width, drag.startLeft + dx)), y: Math.max(8, Math.min(100 - panel.height, drag.startTop + dy)) };
      return { ...panel, width: Math.max(24, Math.min(70, 100 - panel.x, drag.startWidth + dx)), height: Math.max(14, Math.min(55, 100 - panel.y, drag.startHeight + dy)) };
    }));
  };

  const [cafeDialogues, setCafeDialogues] = useState<CafeDialogue[]>(() => {
    try {
      const saved = localStorage.getItem('wild-polissya-cafe-dialogues-v1');
      if (!saved) return DEFAULT_CAFE_DIALOGUES;
      const parsed: unknown = JSON.parse(saved);
      return Array.isArray(parsed) && parsed.length === 2 && parsed.every((item) => item && typeof item === 'object' && typeof item.id === 'number' && typeof item.name === 'string' && typeof item.text === 'string' && [item.x, item.y, item.width, item.height].every((value) => typeof value === 'number' && Number.isFinite(value)))
        ? parsed as CafeDialogue[]
        : DEFAULT_CAFE_DIALOGUES;
    } catch { return DEFAULT_CAFE_DIALOGUES; }
  });
  const cafeDragRef = useRef<CafeDrag | null>(null);

  useEffect(() => {
    try { localStorage.setItem('wild-polissya-cafe-dialogues-v1', JSON.stringify(cafeDialogues)); } catch { /* storage may be unavailable */ }
  }, [cafeDialogues]);

  const startCafeDialogueInteraction = (id: number, mode: 'move' | 'resize', event: React.PointerEvent<HTMLElement>) => {
    if (!cafeEditorOpen) return;
    event.preventDefault();
    event.stopPropagation();
    const box = cafeDialogues.find((item) => item.id === id);
    if (!box) return;
    cafeDragRef.current = { id, mode, startX: event.clientX, startY: event.clientY, startLeft: box.x, startTop: box.y, startWidth: box.width, startHeight: box.height };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveCafeDialogueInteraction = (event: React.PointerEvent<HTMLElement>) => {
    const drag = cafeDragRef.current;
    if (!cafeEditorOpen || !drag) return;
    const dx = (event.clientX - drag.startX) / window.innerWidth * 100;
    const dy = (event.clientY - drag.startY) / window.innerHeight * 100;
    setCafeDialogues((current) => current.map((box) => {
      if (box.id !== drag.id) return box;
      if (drag.mode === 'move') return { ...box, x: Math.max(0, Math.min(100 - box.width, drag.startLeft + dx)), y: Math.max(8, Math.min(100 - box.height, drag.startTop + dy)) };
      return { ...box, width: Math.max(24, Math.min(70, 100 - box.x, drag.startWidth + dx)), height: Math.max(14, Math.min(55, 100 - box.y, drag.startHeight + dy)) };
    }));
  };

  useEffect(() => {
    if (activeId === 'railway') setRailwayImageFailed(false);
    if (activeId === 'trade') setTradeImageFailed(false);
    if (activeId === 'warehouse') setWarehouseImageFailed(false);
    if (activeId === 'amber') setAmberWorkshopImageFailed(false);
  }, [activeId]);

  useEffect(() => {
    if (activeId === 'gameclub') {
      window.dispatchEvent(new Event('hromada:gameclub-open'));
      return () => { window.dispatchEvent(new Event('hromada:gameclub-close')); };
    }
  }, [activeId]);

  const movePlace = (id: PlaceId, event: React.PointerEvent<HTMLButtonElement>) => {
    if (!editorOpen || id === 'trade' || !mapRef.current) return;
    const rect = mapRef.current.getBoundingClientRect();
    const x = Math.max(2, Math.min(98, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(5, Math.min(95, ((event.clientY - rect.top) / rect.height) * 100));
    setPlaces((current) => current.map((place) => place.id === id ? { ...place, x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) } : place));
  };

  const copyCoordinates = async () => {
    const payload = { location: 'Місто Рокитне', format: 1, places: Object.fromEntries(places.map(({ id, x, y, size }) => [id, { x, y, size }])) };
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      window.alert('Координати скопійовано. Надішли їх у чат, щоб записати в GitHub.');
    } catch {
      window.prompt('Скопіюй координати міста:', JSON.stringify(payload, null, 2));
    }
  };

  return (
    <main className="city-location-screen dp-city-screen fixed inset-0 z-[95] isolate h-[100dvh] w-screen overflow-hidden bg-[#080d0b] text-white">
      <div className="absolute inset-0 z-0">
        {!imageFailed ? (
          <img key={CITY_IMAGE_URL} src={CITY_IMAGE_URL} alt="Міська локація Рокитне" draggable={false} fetchPriority="high" decoding="async" onError={() => setImageFailed(true)} className="absolute inset-0 h-full w-full select-none object-cover object-center" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-[#14231a] p-8 text-center">
            <div className="max-w-sm">
              <MapPin className="mx-auto mb-3 h-10 w-10 text-emerald-300" />
              <p className="text-lg font-bold">Фото міста не завантажилося</p>
              <p className="mt-2 text-xs text-white/60">Перевір оригінальний файл у репозиторії. Інтерактивні локації залишаються доступними.</p>
              <button onClick={() => setImageFailed(false)} className="mt-4 rounded-lg border border-white/20 bg-black/40 px-4 py-2 text-xs font-bold">Спробувати ще раз</button>
            </div>
          </div>
        )}
      </div>

      <header className="pointer-events-none absolute inset-x-0 top-[48px] z-30 flex items-start justify-between gap-2 px-2.5 pt-[max(9px,env(safe-area-inset-top))] sm:px-4 sm:pt-4">
        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-emerald-200/30 bg-[#07130e]/85 px-3 py-1.5 shadow-[0_5px_22px_rgba(0,0,0,.55),inset_0_1px_0_rgba(255,255,255,.1)] backdrop-blur-xl">
          <span className="flex h-6 w-6 items-center justify-center rounded-full border border-emerald-200/35 bg-emerald-400/15 text-emerald-200"><MapPin className="h-3.5 w-3.5" /></span>
          <div className="leading-none">
            <h1 className="text-[12px] font-black tracking-[.16em] text-white sm:text-sm">РОКИТНЕ</h1>
            <p className="mt-1 text-[8px] font-bold tracking-[.16em] text-emerald-200/75">ПОЛІССЯ</p>
          </div>
        </div>
        <button type="button" onClick={() => { setEditorOpen((open) => !open); setDraggingId(null); setActiveId(null); }} className="pointer-events-auto absolute right-2 top-[10px] rounded-full border border-amber-200/30 bg-[#09120d]/90 px-3 py-1.5 text-[10px] font-black text-amber-100 shadow-lg backdrop-blur sm:right-4 sm:top-[12px]">{editorOpen ? 'Завершити' : 'Редагувати місто'}</button>
      </header>

      <section ref={mapRef} className={`absolute inset-0 z-10 ${editorOpen ? 'touch-none' : ''}`} aria-label="Заклади міста Рокитне">
        {places.map(({ id, title, x, y, size }) => (
          <button
            key={id}
            type="button"
            onClick={() => { if (!editorOpen) setActiveId(id); }}
            onPointerDown={(event) => { if (editorOpen && id !== 'trade') { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); setDraggingId(id); movePlace(id, event); } }}
            onPointerMove={(event) => { if (editorOpen && id !== 'trade' && draggingId === id) movePlace(id, event); }}
            onPointerUp={() => setDraggingId(null)}
            onPointerCancel={() => setDraggingId(null)}
            aria-label={editorOpen && id !== 'trade' ? 'Перетягнути: ' + title : title}
            title={title}
            style={{ left: x + '%', top: y + '%', transform: 'translate(-50%, -50%) scale(' + size + ')' }}
            className={`city-location-marker group absolute flex min-h-12 min-w-12 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-1.5 rounded-xl text-emerald-50 drop-shadow-[0_4px_10px_rgba(0,0,0,.95)] transition-transform duration-150 hover:z-20 hover:brightness-125 active:brightness-125 ${editorOpen && id !== 'trade' ? 'cursor-grab ring-2 ring-amber-300/80' : ''} ${draggingId === id ? 'z-30 cursor-grabbing' : ''}`}
          >
            <span className="max-w-28 whitespace-normal break-words rounded-md border border-amber-100/25 bg-gradient-to-b from-[#29372d]/95 to-[#080e0a]/95 px-1.5 py-0.5 text-center text-[8px] font-black leading-tight tracking-wide text-[#fff5d8] shadow-[0_3px_10px_rgba(0,0,0,.8),inset_0_1px_0_rgba(255,255,255,.14)] backdrop-blur-sm sm:text-[9px] group-hover:border-amber-200/70 group-hover:text-amber-100">{title}</span>
          </button>
        ))}
      </section>

      {editorOpen && (
        <div className="absolute bottom-[max(18px,env(safe-area-inset-bottom))] left-1/2 z-50 w-[min(94vw,390px)] -translate-x-1/2 rounded-2xl border border-amber-200/30 bg-[#08120c]/95 p-3 text-white shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2">
            <div><p className="text-xs font-black text-amber-200">РЕДАКТОР МІСТА</p><p className="mt-1 text-[10px] text-white/65">Перетягни значок у потрібне місце</p></div>
            <button type="button" onClick={copyCoordinates} className="rounded-xl border border-emerald-200/30 bg-emerald-500/15 px-3 py-2 text-[10px] font-black text-emerald-100">Копіювати координати</button>
          </div>
          <p className="mt-2 text-[10px] text-amber-100/80">Зараз редагуються всі значки, крім «Обмінник і ломбард»</p>
        </div>
      )}

      {!activePlace && !editorOpen && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center pb-[max(18px,env(safe-area-inset-bottom))]">
          <div className="rounded-full border border-white/15 bg-black/70 px-4 py-2 text-center text-[11px] font-semibold text-white/90 shadow-xl backdrop-blur-md">Натисни на позначку, щоб відкрити заклад</div>
        </div>
      )}

      {activePlace?.id === 'gameclub' ? (
        <GameClub userId={userId} playerName={playerName} playerAvatar={playerAvatar} credits={credits} onChangeCredits={onChangeCredits} onClose={() => setActiveId(null)} />
      ) : activePlace?.id === 'market' ? (
        <section className="city-market-photo-scene fixed inset-0 z-40 overflow-hidden bg-[#080706]" aria-label="Центральний ринок Рокитного">
          {!marketImageFailed ? (
            <img
              src={MARKET_IMAGE_URL}
              alt="Поліський ринок у Рокитному"
              draggable={false}
              fetchPriority="high"
              decoding="async"
              onError={() => setMarketImageFailed(true)}
              className="absolute inset-0 h-full w-full select-none object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-[#17110c] p-6 text-center">
              <div>
                <p className="text-lg font-bold text-amber-100">Фото ринку не завантажилося</p>
                <button type="button" onClick={() => setMarketImageFailed(false)} className="mt-4 rounded-lg border border-amber-100/30 bg-black/40 px-4 py-2 text-xs font-bold text-amber-50">Спробувати ще раз</button>
              </div>
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-50 flex items-start justify-between gap-3 bg-transparent px-3 pb-10 pt-[max(12px,env(safe-area-inset-top))] sm:px-5 sm:pt-5">
            <div className="rounded-lg border border-amber-100/25 bg-black/50 px-3 py-2 text-amber-50 shadow-lg backdrop-blur-sm">
              <p className="text-[9px] font-bold tracking-[.2em] text-amber-200/80">РОКИТНЕ · ПОЛІССЯ</p>
              <h2 className="text-base font-black">Центральний ринок</h2>
            </div>
            <button type="button" onClick={() => setActiveId(null)} aria-label="Повернутися до міста" className="pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-100/30 bg-black/55 text-amber-50 shadow-lg backdrop-blur-sm">
              <X className="h-5 w-5" />
            </button>
          </div>
          <MarketTrading gameState={gameState} onSellFish={onSellMarketFish} onSellWildlife={onSellMarketWildlife} onSellLoot={onSellMarketLoot} onSellInventory={onSellMarketInventory} onSellAmberRaw={onSellAmberRaw} onSellAllMarketGoods={onSellAllMarketGoods} onBuyMarketLoot={onBuyMarketLoot} onUpdateThiefDailyStock={onUpdateThiefDailyStock} onClose={() => setActiveId(null)} />
        </section>
      ) : activePlace?.id === 'shop' ? (
        <section className="city-universal-store-photo-scene fixed inset-0 z-40 overflow-hidden bg-[#080706]" aria-label="Універсальний магазин Рокитного">
          {!storeImageFailed ? (
            <img
              src={UNIVERSAL_STORE_IMAGE_URL}
              alt="Інтер'єр універсального магазину Рокитного"
              draggable={false}
              fetchPriority="high"
              decoding="async"
              onError={() => setStoreImageFailed(true)}
              className="absolute inset-0 z-0 h-full w-full select-none object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 z-0 flex items-center justify-center bg-[#17110c] p-6 text-center">
              <p className="text-lg font-bold text-amber-100">Фото універсального магазину не завантажилося</p>
            </div>
          )}
          <UniversalStore
            gameState={gameState}
            onClose={() => setActiveId(null)}
            onBuyRod={onBuyRod}
            onBuyReel={onBuyReel}
            onBuyLine={onBuyLine}
            onBuyFloat={onBuyFloat}
            onBuyFeeder={onBuyFeeder}
            onBuyHook={onBuyHook}
            onBuySinker={onBuySinker}
            onBuyBottomRig={onBuyBottomRig}
            onBuyGear={onBuyGear}
            onBuyPremiumGear={onBuyPremiumGear}
            onBuyBait={onBuyBait}
            onBuyFlavoring={onBuyFlavoring}
            onBuyGroundbait={onBuyGroundbait}
            onBuyConsumable={onBuyConsumable}
          />
        </section>
      ) : activePlace?.id === 'cafe' ? (
        <section className="city-cafe-photo-scene fixed inset-0 z-40 overflow-hidden bg-[#080706]" aria-label="Інтер'єр кафе">
          <div
            className="pointer-events-none absolute inset-0 z-20 touch-none"
            onPointerMove={moveCafeDialogueInteraction}
            onPointerUp={() => { cafeDragRef.current = null; }}
            onPointerCancel={() => { cafeDragRef.current = null; }}
          >
            {cafeDialogues.map((dialogue, index) => (
              <article
                key={dialogue.id}
                className="pointer-events-auto absolute flex flex-col overflow-hidden rounded-xl border-2 border-[#9b7545]/90 bg-[linear-gradient(145deg,rgba(255,248,222,.96),rgba(224,199,151,.94))] text-[#392719] shadow-[0_8px_28px_rgba(0,0,0,.55),inset_0_0_0_2px_rgba(255,255,255,.5)]"
                style={{ left: dialogue.x + '%', top: dialogue.y + '%', width: dialogue.width + '%', height: dialogue.height + '%' }}
              >
                <div
                  className={`flex min-h-8 items-center justify-between gap-2 border-b border-[#8a6339]/45 bg-[#79532f]/15 px-2.5 py-1.5 ${cafeEditorOpen ? 'cursor-move touch-none' : ''}`}
                >
                  {cafeEditorOpen ? (
                    <input aria-label={`Ім’я персонажа ${index + 1}`} value={dialogue.name} onChange={(event) => setCafeDialogues((items) => items.map((item) => item.id === dialogue.id ? { ...item, name: event.target.value } : item))} className="min-w-0 flex-1 bg-transparent text-xs font-black outline-none placeholder:text-[#735b3e]" placeholder="Ім’я (поки порожньо)" />
                  ) : <h3 className="truncate text-xs font-black">{dialogue.name}</h3>}
                  {cafeEditorOpen && <span onPointerDown={(event) => startCafeDialogueInteraction(dialogue.id, 'move', event)} className="shrink-0 cursor-move touch-none text-[9px] font-bold uppercase tracking-wider text-[#755432]">Перетягни</span>}
                </div>
                <div className="min-h-0 flex-1 p-2.5">
                  {cafeEditorOpen ? (
                    <textarea aria-label={`Репліка персонажа ${index + 1}`} value={dialogue.text} onChange={(event) => setCafeDialogues((items) => items.map((item) => item.id === dialogue.id ? { ...item, text: event.target.value } : item))} className="h-full w-full resize-none bg-transparent text-[clamp(10px,2.5vw,14px)] font-semibold leading-relaxed outline-none placeholder:text-[#735b3e]" placeholder="Місце для діалогу" />
                  ) : <p className="whitespace-pre-wrap text-[clamp(10px,2.5vw,14px)] font-semibold leading-relaxed">{dialogue.text}</p>}
                </div>
                {cafeEditorOpen && (
                  <button type="button" aria-label="Змінити розмір вікна" onPointerDown={(event) => startCafeDialogueInteraction(dialogue.id, 'resize', event)} className="absolute bottom-0 right-0 flex h-7 w-7 touch-none cursor-nwse-resize items-end justify-end bg-[#79532f]/20 p-1 text-[#684827]">
                    <span className="text-lg font-black leading-none">⌟</span>
                  </button>
                )}
              </article>
            ))}
          </div>

          {!cafeImageFailed ? (
            <img
              src={CAFE_IMAGE_URL}
              alt="Інтер'єр кафе"
              draggable={false}
              fetchPriority="high"
              decoding="async"
              onError={() => setCafeImageFailed(true)}
              className="absolute inset-0 h-full w-full select-none object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-[#17110c] p-6 text-center">
              <div>
                <p className="text-lg font-bold text-amber-100">Фото кафе не завантажилося</p>
                <button type="button" onClick={() => setCafeImageFailed(false)} className="mt-4 rounded-lg border border-amber-100/30 bg-black/40 px-4 py-2 text-xs font-bold text-amber-50">Спробувати ще раз</button>
              </div>
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 bg-gradient-to-b from-black/65 to-transparent px-3 pb-8 pt-[max(12px,env(safe-area-inset-top))] sm:px-5 sm:pt-5">
            <button type="button" onClick={() => { setCafeEditorOpen((open) => !open); cafeDragRef.current = null; }} className="pointer-events-auto absolute right-16 top-[max(12px,env(safe-area-inset-top))] rounded-lg border border-amber-100/35 bg-black/65 px-3 py-2 text-[10px] font-black text-amber-50 shadow-lg backdrop-blur-sm sm:right-20 sm:top-5">
              {cafeEditorOpen ? 'Готово' : 'Редагувати діалоги'}
            </button>

            <div className="rounded-lg border border-amber-100/25 bg-black/45 px-3 py-2 text-amber-50 shadow-lg backdrop-blur-sm">
              <p className="text-[9px] font-bold tracking-[.2em] text-amber-200/80">РОКИТНЕ</p>
              <h2 className="text-base font-black">Кафе</h2>
            </div>
            <button type="button" onClick={() => setActiveId(null)} aria-label="Повернутися до міста" className="pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-100/30 bg-black/55 text-amber-50 shadow-lg backdrop-blur-sm">
              <X className="h-5 w-5" />
            </button>
          </div>
        </section>
      ) : activePlace?.id === 'restaurant' ? (
        <section className="city-restaurant-photo-scene fixed inset-0 z-40 overflow-hidden bg-[#080706]" aria-label="Ресторан Рокитного">
          <div className="pointer-events-none absolute inset-0 z-20" onPointerMove={moveRestaurantPanelInteraction} onPointerUp={() => { restaurantDragRef.current = null; }} onPointerCancel={() => { restaurantDragRef.current = null; }}>
            {restaurantPanels.map((panel) => (
              <article key={panel.id} className="restaurant-task-window pointer-events-auto absolute flex flex-col overflow-hidden rounded-xl border" style={{ left: panel.x + "%", top: panel.y + "%", width: panel.width + "%", height: panel.height + "%" }}>
                <div className={"flex min-h-9 items-center justify-between gap-2 border-b border-[#8a6339]/45 bg-[#79532f]/15 px-2.5 py-1.5 " + (restaurantEditorOpen ? "cursor-move touch-none" : "")}>
                  {restaurantEditorOpen ? <input aria-label={"Назва вікна ресторану " + panel.id} value={panel.title} onChange={(event) => setRestaurantPanels((items) => items.map((item) => item.id === panel.id ? { ...item, title: event.target.value } : item))} className="min-w-0 flex-1 bg-transparent text-xs font-black outline-none placeholder:text-[#735b3e]" placeholder="Назва вікна" /> : <h3 className="truncate text-xs font-black">{panel.title}</h3>}
                  {restaurantEditorOpen && <span onPointerDown={(event) => startRestaurantPanelInteraction(panel.id, "move", event)} className="shrink-0 cursor-move touch-none text-[9px] font-bold uppercase tracking-wider text-[#755432]">Перетягни</span>}
                </div>
                <div className="min-h-0 flex-1 p-2.5">
                  {restaurantEditorOpen ? <textarea aria-label={"Опис вікна ресторану " + panel.id} value={panel.content} onChange={(event) => setRestaurantPanels((items) => items.map((item) => item.id === panel.id ? { ...item, content: event.target.value } : item))} className="h-full w-full resize-none bg-transparent text-[clamp(10px,2.5vw,14px)] font-semibold leading-relaxed outline-none placeholder:text-[#735b3e]" placeholder="Короткий опис вікна" /> : <div className="flex h-full min-h-0 flex-col gap-2"><p className="dp-explanatory-copy shrink-0 whitespace-pre-wrap text-[10px] font-semibold leading-snug">{panel.content}</p><div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">{getRestaurantTasks(getRestaurantDayKey()).filter((task) => task.section === (panel.id === 1 ? 'orders' : 'catch')).map((task) => { const completed = (gameState.completedQuestIds ?? []).includes(task.id); const available = getRestaurantTaskMatches(gameState.keepnet ?? [], task).length; const ready = available >= task.targetCount; return <div key={task.id} className="rounded-lg border border-[#8a6339]/35 bg-white/45 p-2"><div className="flex items-start justify-between gap-2"><b className="text-[10px] leading-tight">{task.title}</b><span className="shrink-0 text-[9px] font-bold">{completed ? 'Здано' : available + '/' + task.targetCount}</span></div><p className="dp-explanatory-copy mt-1 text-[9px] leading-snug">{task.description}</p><div className="mt-1 flex items-center justify-between gap-2 text-[9px] font-bold"><span>₴ {task.rewardCredits} · {task.rewardXp} XP</span><button type="button" disabled={!ready || completed} onClick={() => onCompleteRestaurantTask(task.id)} className="rounded-md border border-[#75502e]/40 bg-[#79532f]/15 px-2 py-1 disabled:opacity-40">{completed ? 'Виконано' : ready ? 'Здати улов' : 'Ще ловити'}</button></div></div>; })}</div></div>}
                </div>
                {restaurantEditorOpen && <button type="button" aria-label="Змінити розмір вікна ресторану" onPointerDown={(event) => startRestaurantPanelInteraction(panel.id, "resize", event)} className="absolute bottom-0 right-0 flex h-7 w-7 touch-none cursor-nwse-resize items-end justify-end bg-[#79532f]/20 p-1 text-[#684827]"><span className="text-lg font-black leading-none">⌟</span></button>}
              </article>
            ))}
          </div>
          {!restaurantImageFailed ? (
            <img
              src={RESTAURANT_IMAGE_URL}
              alt="Інтер'єр поліського ресторану, господар за стійкою та колекціонер за столом"
              draggable={false}
              fetchPriority="high"
              decoding="async"
              onError={() => setRestaurantImageFailed(true)}
              className="absolute inset-0 h-full w-full select-none object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-[#17110c] p-6 text-center">
              <div>
                <p className="text-lg font-bold text-amber-100">Фото ресторану не завантажилося</p>
                <button type="button" onClick={() => setRestaurantImageFailed(false)} className="mt-4 rounded-lg border border-amber-100/30 bg-black/40 px-4 py-2 text-xs font-bold text-amber-50">Спробувати ще раз</button>
              </div>
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-50 flex items-start justify-between gap-3 bg-gradient-to-b from-black/75 via-black/25 to-transparent px-3 pb-10 pt-[max(12px,env(safe-area-inset-top))] sm:px-5 sm:pt-5">
            <button type="button" onClick={() => { setRestaurantEditorOpen((open) => !open); restaurantDragRef.current = null; }} className="pointer-events-auto absolute right-16 top-[max(12px,env(safe-area-inset-top))] rounded-lg border border-amber-100/35 bg-black/65 px-3 py-2 text-[10px] font-black text-amber-50 shadow-lg backdrop-blur-sm sm:right-20 sm:top-5">{restaurantEditorOpen ? "Готово" : "Редагувати вікна"}</button>
            <div className="rounded-lg border border-amber-100/30 bg-[#17130e]/70 px-3 py-2 text-amber-50 shadow-lg backdrop-blur-sm">
              <p className="text-[9px] font-bold tracking-[.2em] text-amber-200/80">РОКИТНЕ · ПОЛІССЯ</p>
              <h2 className="text-base font-black">Ресторан</h2>
              <p className="dp-explanatory-copy mt-1 text-[10px] text-amber-100/80">Господар закладу · Колекціонер</p>
            </div>
            <button type="button" onClick={() => setActiveId(null)} aria-label="Повернутися до міста" className="pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-100/30 bg-black/60 text-amber-50 shadow-lg backdrop-blur-sm">
              <X className="h-5 w-5" />
            </button>
          </div>
        </section>
      ) : activePlace?.id === 'railway' ? (
        <section className="city-railway-photo-scene fixed inset-0 z-40 overflow-hidden bg-[#080706]" aria-label="Залізничний вокзал Рокитного">
          {!railwayImageFailed ? (
            <img
              src={RAILWAY_IMAGE_URL}
              alt="Інтер'єр старовинного залізничного вокзалу Полісся: каса, карта, розклад і механічний пристрій секретного коду"
              draggable={false}
              fetchPriority="high"
              decoding="async"
              onError={() => setRailwayImageFailed(true)}
              className="absolute inset-0 h-full w-full select-none object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-[#17110c] p-6 text-center">
              <div>
                <p className="text-lg font-bold text-amber-100">Фото залізничного вокзалу не завантажилося</p>
                <button type="button" onClick={() => setRailwayImageFailed(false)} className="mt-4 rounded-lg border border-amber-100/30 bg-black/40 px-4 py-2 text-xs font-bold text-amber-50">Спробувати ще раз</button>
              </div>
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-50 flex items-start justify-between gap-3 bg-gradient-to-b from-black/75 via-black/25 to-transparent px-3 pb-10 pt-[max(12px,env(safe-area-inset-top))] sm:px-5 sm:pt-5">
            <div className="rounded-lg border border-amber-100/30 bg-[#17130e]/70 px-3 py-2 text-amber-50 shadow-lg backdrop-blur-sm">
              <p className="text-[9px] font-bold tracking-[.2em] text-amber-200/80">РОКИТНЕ · ПОЛІССЯ</p>
              <h2 className="text-base font-black">Залізничний вокзал</h2>
              <p className="dp-explanatory-copy mt-1 text-[10px] text-amber-100/80">Каса · Розклад · Таємний код</p>
            </div>
            <button type="button" onClick={() => setActiveId(null)} aria-label="Повернутися до міста" className="pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-100/30 bg-black/60 text-amber-50 shadow-lg backdrop-blur-sm">
              <X className="h-5 w-5" />
            </button>
          </div>
        </section>
      ) : activePlace?.id === 'trade' ? (
        <section className="city-trade-photo-scene fixed inset-0 z-40 overflow-hidden bg-[#080706]" aria-label="Обмінник і ломбард Рокитного">
          {!tradeImageFailed ? (
            <img
              src={TRADE_IMAGE_URL}
              alt="Інтер'єр таємничого поліського обмінника й ломбарду"
              draggable={false}
              fetchPriority="high"
              decoding="async"
              onError={() => setTradeImageFailed(true)}
              className="absolute inset-0 h-full w-full select-none object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-[#17110c] p-6 text-center">
              <div>
                <p className="text-lg font-bold text-amber-100">Фото обмінника й ломбарду не завантажилося</p>
                <button type="button" onClick={() => setTradeImageFailed(false)} className="mt-4 rounded-lg border border-amber-100/30 bg-black/40 px-4 py-2 text-xs font-bold text-amber-50">Спробувати ще раз</button>
              </div>
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-50 flex items-start justify-between gap-3 bg-gradient-to-b from-black/75 via-black/25 to-transparent px-3 pb-10 pt-[max(12px,env(safe-area-inset-top))] sm:px-5 sm:pt-5">
            <div className="rounded-lg border border-amber-100/30 bg-[#17130e]/75 px-3 py-2 text-amber-50 shadow-lg backdrop-blur-sm">
              <p className="text-[9px] font-bold tracking-[.2em] text-amber-200/80">РОКИТНЕ · ПОЛІССЯ</p>
              <h2 className="text-base font-black">Обмінник і ломбард</h2>
              <p className="dp-explanatory-copy mt-1 text-[10px] text-amber-100/80">Скупка епічних і легендарних знахідок</p>
            </div>
            <button type="button" onClick={() => setActiveId(null)} aria-label="Повернутися до міста" className="pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-100/30 bg-black/60 text-amber-50 shadow-lg backdrop-blur-sm">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="absolute inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-50 mx-auto flex max-h-[72dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-2 border-[#a77a43] bg-[linear-gradient(145deg,rgba(30,25,18,.96),rgba(9,10,9,.96))] text-[#fff8e8] shadow-[0_14px_48px_rgba(0,0,0,.78),inset_0_0_0_1px_rgba(255,226,166,.16)] backdrop-blur-md sm:bottom-5">
            <div className="shrink-0 border-b border-amber-100/20 px-3 pb-2.5 pt-3 sm:px-4">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-200/35 bg-amber-400/10 text-xl">⚖</div>
                <div className="min-w-0">
                  <p className="text-[9px] font-black tracking-[.18em] text-amber-200">СКУПНИК · ОБМІННИК І ЛОМБАРД</p>
                  <h3 className="text-sm font-black">Оцінка цінних речей</h3>
                </div>
              </div>
              <p className="mt-2 text-[12px] font-semibold leading-relaxed text-white">«Привіт! Є щось рідкісне? Принось, я куплю. Особливо цікавлять цінні знахідки та бурштинові прикраси»</p>
              <p className="dp-explanatory-copy mt-1 text-[10px] text-amber-100/75">За епічні плачу ×4, за легендарні ×6 від базової ціни ринку. Готові бурштинові прикраси скуповую за базовою ціною, без націнки. Сирий бурштин і валюту не скуповую.</p>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2.5 sm:p-3">
              {(() => {
                const eligibleLoot = (gameState.foundLoot ?? [])
                  .map((entry) => ({ entry, item: LOOT_MAP[entry.itemId] }))
                  .filter((row) => row.item && (row.item.rarity === 'epic' || row.item.rarity === 'legendary') && row.item.category !== 'consumable' && row.entry.value > 0)
                  .map((row) => ({ kind: 'loot' as const, uid: row.entry.uid, name: row.item!.name, rarity: row.item!.rarity, weight: row.item!.weightKg, price: getPawnshopOfferPrice(row.entry.value, row.item!.rarity === 'legendary' ? 'legendary' : 'epic') }));
                const eligibleAmber = (gameState.amberProducts ?? [])
                  .filter((product) => product.marketValueUah > 0 && !(gameState.amberSoldProductUids ?? []).includes(product.uid))
                  .map((product) => ({ kind: 'amber' as const, uid: product.uid, name: product.name, rarity: 'amber' as const, weight: product.weightG, price: getPawnshopOfferPrice(product.marketValueUah, 'amber') }));
                const items = [...eligibleLoot, ...eligibleAmber].sort((a, b) => b.price - a.price);
                if (!items.length) return <div className="rounded-xl border border-amber-100/20 bg-black/25 px-3 py-5 text-center"><p className="text-sm font-bold text-white">«Поки що не маєш нічого з того, що мене цікавить»</p><p className="dp-explanatory-copy mt-1 text-[10px] text-amber-100/65">Знайди епічну або легендарну річ чи принеси готову бурштинову прикрасу.</p></div>;
                return <div className="space-y-2">{items.map((item) => {
                  const rarityLabel = item.rarity === 'legendary' ? 'Легендарна знахідка' : item.rarity === 'epic' ? 'Епічна знахідка' : 'Бурштиновий виріб';
                  const weightLabel = item.kind === 'amber' ? (item.weight / 1000).toFixed(3) + ' кг' : item.weight < 1 ? (item.weight * 1000).toFixed(0) + ' г' : item.weight.toFixed(2) + ' кг';
                  const story = item.kind === 'amber' ? getAmberPawnshopStory(item.name) : getPawnshopStory(gameState.foundLoot.find((entry) => entry.uid === item.uid)?.itemId ?? '', item.name);
                  const storyOpen = expandedPawnshopStoryUid === item.uid;
                  return <article key={item.kind + ':' + item.uid} className="rounded-xl border border-amber-100/20 bg-black/35 p-2.5">
                    <div className="flex items-center gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-[12px] font-bold leading-snug text-white">{item.name}</p>
                        <p className="dp-explanatory-copy mt-0.5 text-[9px] font-semibold text-amber-100/75">{rarityLabel} · {weightLabel}</p>
                        <p className="mt-1 text-[12px] font-black text-amber-200">₴ {item.price.toLocaleString('uk-UA')}</p>
                      </div>
                      <button type="button" onClick={() => setExpandedPawnshopStoryUid(storyOpen ? null : item.uid)} aria-expanded={storyOpen} className="shrink-0 rounded-lg border border-white/25 bg-white/10 px-2.5 py-2 text-[10px] font-bold text-white active:scale-[.98]">{storyOpen ? 'Сховати історію' : 'Історія речі'}</button>
                      <button type="button" onClick={() => { if (item.kind === 'loot') onSellPawnshopLoot(item.uid); else onSellAmberProduct(item.uid, item.price); }} className="shrink-0 rounded-lg border border-amber-200/45 bg-amber-500/20 px-3 py-2 text-[10px] font-black text-white shadow-sm active:scale-[.98]">Продати</button>
                    </div>
                    {storyOpen && <div className="mt-2 rounded-lg border border-amber-200/20 bg-[#20190f]/80 p-3">
                      <p className="text-[11px] font-black text-amber-200">{story.title}</p>
                      <p className="mt-1 text-[9px] font-semibold text-amber-100/65">{story.era}</p>
                      <p className="mt-2 whitespace-pre-line text-[11px] leading-relaxed text-white/95">{story.text}</p>
                      <p className="mt-2 border-t border-amber-100/15 pt-2 text-[9px] italic text-amber-100/55">Переказ скупника. Художня історія, а не підтверджена біографія цієї знахідки.</p>
                    </div>}
                  </article>;
                })}</div>;
              })()}
            </div>
            <div className="shrink-0 border-t border-amber-100/15 px-3 py-2 text-center">
              <p className="dp-explanatory-copy text-[9px] text-amber-100/65">Кожна річ продається окремо. Після продажу вона зникає зі списку, а гривні надходять на рахунок.</p>
            </div>
          </div>
        </section>
      ) : activePlace?.id === 'amber' ? (
        <section className="city-amber-workshop-photo-scene fixed inset-0 z-40 overflow-hidden bg-[#080706]" aria-label="Бурштинова майстерня Дикого Полісся">
          {!amberWorkshopImageFailed ? (
            <img
              src={AMBER_WORKSHOP_IMAGE_URL}
              alt="Майстер вручну обробляє бурштин у поліській майстерні"
              draggable={false}
              fetchPriority="high"
              decoding="async"
              onError={() => setAmberWorkshopImageFailed(true)}
              className="absolute inset-0 h-full w-full select-none object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-[#17110c] p-6 text-center">
              <div>
                <p className="text-lg font-bold text-amber-100">Фото бурштинової майстерні не завантажилося</p>
                <button type="button" onClick={() => setAmberWorkshopImageFailed(false)} className="mt-4 rounded-lg border border-amber-100/30 bg-black/40 px-4 py-2 text-xs font-bold text-amber-50">Спробувати ще раз</button>
              </div>
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-50 flex items-start justify-between gap-3 bg-gradient-to-b from-black/80 via-black/30 to-transparent px-3 pb-12 pt-[max(12px,env(safe-area-inset-top))] sm:px-5 sm:pt-5">
            <div className="rounded-lg border border-amber-100/30 bg-[#21170e]/75 px-3 py-2 text-amber-50 shadow-lg backdrop-blur-sm">
              <p className="text-[9px] font-bold tracking-[.2em] text-amber-200/80">ДИКЕ ПОЛІССЯ · РОКИТНЕ</p>
              <h2 className="text-base font-black">Бурштинова майстерня</h2>
              <p className="dp-explanatory-copy mt-1 text-[10px] text-amber-100/80">Обробка бурштину · Прикраси · Майстерня</p>
            </div>
            <button type="button" onClick={() => setActiveId(null)} aria-label="Повернутися до міста" className="pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-100/30 bg-black/60 text-amber-50 shadow-lg backdrop-blur-sm">
              <X className="h-5 w-5" />
            </button>
          </div>
          <AmberWorkshop
            gameState={gameState}
            onSellRaw={onSellAmberRaw}
            onExchangeRaw={onExchangeAmberRaw}
            onStartProduction={onStartAmberProduction}
            onCollectProduct={onCollectAmberProduct}
            onClose={() => setActiveId(null)}
          />
        </section>
      ) : activePlace?.id === 'warehouse' ? (
        <section className="city-warehouse-photo-scene fixed inset-0 z-40 overflow-hidden bg-[#080706]" aria-label="Старий склад спорядження Дикого Полісся">
          {!warehouseImageFailed ? (
            <img
              src={WAREHOUSE_IMAGE_URL}
              alt="Величезний старий склад із транспортом і обладнанням для пошуку бурштину"
              draggable={false}
              fetchPriority="high"
              decoding="async"
              onError={() => setWarehouseImageFailed(true)}
              className="absolute inset-0 h-full w-full select-none object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-[#17110c] p-6 text-center">
              <div>
                <p className="text-lg font-bold text-amber-100">Фото старого складу не завантажилося</p>
                <button type="button" onClick={() => setWarehouseImageFailed(false)} className="mt-4 rounded-lg border border-amber-100/30 bg-black/40 px-4 py-2 text-xs font-bold text-amber-50">Спробувати ще раз</button>
              </div>
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-50 flex items-start justify-between gap-3 bg-gradient-to-b from-black/80 via-black/30 to-transparent px-3 pb-12 pt-[max(12px,env(safe-area-inset-top))] sm:px-5 sm:pt-5">
            <div className="rounded-lg border border-amber-100/30 bg-[#17130e]/75 px-3 py-2 text-amber-50 shadow-lg backdrop-blur-sm">
              <p className="text-[9px] font-bold tracking-[.2em] text-amber-200/80">ДИКЕ ПОЛІССЯ · РОКИТНЕ</p>
              <h2 className="text-base font-black">Старий склад</h2>
              <p className="dp-explanatory-copy mt-1 text-[10px] text-amber-100/80">Техніка · Обладнання · Спорядження</p>
            </div>
            <button type="button" onClick={() => setActiveId(null)} aria-label="Повернутися до міста" className="pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-100/30 bg-black/60 text-amber-50 shadow-lg backdrop-blur-sm">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="absolute inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-50 mx-auto max-h-[58dvh] max-w-3xl overflow-y-auto rounded-2xl border border-amber-100/30 bg-[#100d09]/90 p-3 text-amber-50 shadow-2xl backdrop-blur-md sm:p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="text-[9px] font-black tracking-[.2em] text-amber-300/80">СТАРИЙ СКЛАД · ПРОДАЖ ТРАНСПОРТУ</p>
                <h3 className="text-base font-black sm:text-lg">Транспорт</h3>
              </div>
              <span className="shrink-0 rounded-lg border border-amber-100/20 bg-black/30 px-2 py-1 text-[10px] font-bold">Ваш гараж: {(gameState.ownedVehicleIds ?? []).length}</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {[
                { id: 'scooter', name: 'Скутер', description: 'Легкий транспорт для пересування міськими та звичайними локаціями.', priceUah: 50_000, priceGold: 0, currency: 'credits' as const, icon: '41_scooter.webp' },
                { id: 'motorcycle', name: 'Мотоцикл', description: 'Швидкий двоколісний транспорт для поїздок між доступними місцями.', priceUah: 70_000, priceGold: 0, currency: 'credits' as const, icon: '42_motorcycle.webp' },
                { id: 'quad_bike', name: 'Квадроцикл', description: 'Позашляховий транспорт для боліт, лісу та майбутнього видобутку бурштину.', priceUah: 350_000, priceGold: 0, currency: 'amber' as const, icon: '44_atv.webp' },
                { id: 'uaz', name: 'УАЗ', description: 'Позашляховик для пересування поліськими локаціями.', priceUah: 450_000, priceGold: 0, currency: 'amber' as const, icon: '43_uaz.webp' },
                { id: 'land_rover_defender', name: 'Land Rover Defender', description: 'Експедиційний автомобіль для далеких поїздок та інших карт, зокрема Чорнобиля.', priceUah: 0, priceGold: 20, currency: 'gold' as const, icon: '45_expedition.webp' },
              ].map((vehicle) => {
                const owned = (gameState.ownedVehicleIds ?? []).includes(vehicle.id);
                const amberPrice = vehicle.currency === 'amber' && vehicle.priceUah
                  ? vehicle.priceUah / AMBER_CURRENCY_UAH
                  : 0;
                const priceLabel = vehicle.currency === 'credits'
                  ? `${vehicle.priceUah?.toLocaleString('uk-UA')} грн`
                  : vehicle.currency === 'amber'
                    ? `${vehicle.priceUah?.toLocaleString('uk-UA')} грн · ${amberPrice.toLocaleString('uk-UA')} бурштину`
                    : `${vehicle.priceGold} золотих`;
                return (
                  <article key={vehicle.id} className="rounded-xl border border-amber-100/20 bg-black/35 p-3">
                    <div className="flex items-start gap-3">
                      <div className="flex h-14 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-amber-100/15 bg-[#352719]"><img src={`${import.meta.env.BASE_URL}icons/game/${vehicle.icon}`} alt={vehicle.name} className="h-full w-full object-contain p-1" loading="lazy" /></div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-black">{vehicle.name}</h4>
                        <p className="dp-explanatory-copy mt-1 text-[10px] leading-relaxed text-amber-50/70">{vehicle.description}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <p className="text-xs font-black text-amber-200">{priceLabel}</p>
                      <button type="button" disabled={owned} onClick={() => onBuyVehicle(vehicle.id)} className="rounded-lg border border-amber-200/35 bg-amber-500/15 px-3 py-2 text-[10px] font-black text-amber-50 disabled:cursor-default disabled:opacity-60">
                        {owned ? 'У ВЛАСНОСТІ' : 'КУПИТИ'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            <p className="dp-explanatory-copy mt-3 text-center text-[9px] leading-relaxed text-amber-100/55">Придбаний транспорт зберігається у вашій власності. Валюта списується лише після успішної купівлі.</p>
          </div>
        </section>
      ) : activePlace?.id === 'hospital' ? (
        <section className="city-hospital-photo-scene fixed inset-0 z-40 overflow-hidden bg-[#090b0d]" aria-label="Міська лікарня Рокитного">
          {!hospitalImageFailed ? (
            <img
              src={HOSPITAL_IMAGE_URL}
              alt="Пацієнт у лікарняному ліжку та лікар під час огляду"
              draggable={false}
              fetchPriority="high"
              decoding="async"
              onError={() => setHospitalImageFailed(true)}
              className="absolute inset-0 h-full w-full select-none object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-[#202326] p-6 text-center">
              <div>
                <p className="text-lg font-bold text-amber-100">Фото лікарні не завантажилося</p>
                <p className="mt-2 text-xs text-white/60">Перевір файл лікарні в GitHub.</p>
                <button type="button" onClick={() => setHospitalImageFailed(false)} className="mt-4 rounded-lg border border-amber-100/30 bg-black/40 px-4 py-2 text-xs font-bold text-amber-50">Спробувати ще раз</button>
              </div>
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-50 flex items-start justify-between gap-3 bg-gradient-to-b from-black/75 via-black/30 to-transparent px-3 pb-12 pt-[max(12px,env(safe-area-inset-top))] sm:px-5 sm:pt-5">
            <div className="rounded-lg border border-amber-100/30 bg-[#171817]/75 px-3 py-2 text-amber-50 shadow-lg backdrop-blur-sm">
              <p className="text-[9px] font-bold tracking-[.2em] text-amber-200/80">РОКИТНЕ · ПОЛІССЯ</p>
              <h2 className="text-base font-black">Міська лікарня</h2>
            </div>
            <button type="button" onClick={() => setActiveId(null)} aria-label="Повернутися до міста" className="pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-100/30 bg-black/60 text-amber-50 shadow-lg backdrop-blur-sm">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="absolute inset-x-3 bottom-[max(14px,env(safe-area-inset-bottom))] z-50 mx-auto w-full max-w-2xl overflow-hidden rounded-2xl border-2 border-[#9a7444] bg-[linear-gradient(145deg,rgba(28,29,27,.97),rgba(8,10,10,.97))] p-4 text-[#f7edda] shadow-[0_12px_42px_rgba(0,0,0,.75),inset_0_0_0_1px_rgba(255,226,166,.18)] sm:bottom-6 sm:p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#c4a36d]/70 bg-[#30281e] text-2xl shadow-inner">✚</div>
              <div className="min-w-0 flex-1">
                <p className="text-[9px] font-black tracking-[.2em] text-[#d8b77e]">ЛІКАР · МІСЬКА ЛІКАРНЯ</p>
                <h3 className="text-sm font-black tracking-wide">Лікар Андрій Петрович</h3>
              </div>
              <span className="rounded-md border border-[#b58e58]/40 bg-black/25 px-2 py-1 text-[9px] font-bold text-[#e7c994]">ЛІКУВАННЯ</span>
            </div>
            <p className="mt-3 text-[13px] font-medium leading-relaxed sm:text-sm">Лікарня Рокитного. Тут надають медичну допомогу після госпіталізації.</p>
            <p className="mt-3 text-xs text-amber-100/80">Зараз лікування не призначене.</p>
          </div>
        </section>
      ) : activePlace?.id === 'police' ? (
        <section className="city-police-photo-scene fixed inset-0 z-40 overflow-hidden bg-[#080706]" aria-label="Поліцейський відділок">
          {!policeImageFailed ? (
            <img
              src={POLICE_IMAGE_URL}
              alt="Поліцейський відділок: поліцейський біля ув'язненого"
              draggable={false}
              fetchPriority="high"
              decoding="async"
              onError={() => setPoliceImageFailed(true)}
              className="absolute inset-0 h-full w-full select-none object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-[#17110c] p-6 text-center">
              <div>
                <p className="text-lg font-bold text-amber-100">Фото поліцейського відділку не завантажилося</p>
                <button type="button" onClick={() => setPoliceImageFailed(false)} className="mt-4 rounded-lg border border-amber-100/30 bg-black/40 px-4 py-2 text-xs font-bold text-amber-50">Спробувати ще раз</button>
              </div>
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-50 flex items-start justify-between gap-3 bg-gradient-to-b from-black/70 via-black/25 to-transparent px-3 pb-10 pt-[max(12px,env(safe-area-inset-top))] sm:px-5 sm:pt-5">
            <div className="rounded-lg border border-amber-100/25 bg-black/50 px-3 py-2 text-amber-50 shadow-lg backdrop-blur-sm">
              <p className="text-[9px] font-bold tracking-[.2em] text-amber-200/80">РОКИТНЕ · ПОЛІССЯ</p>
              <h2 className="text-base font-black">Поліцейський відділок</h2>
            </div>
            <button type="button" onClick={() => setActiveId(null)} aria-label="Повернутися до міста" className="pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-100/30 bg-black/55 text-amber-50 shadow-lg backdrop-blur-sm">
              <X className="h-5 w-5" />
            </button>
          </div>
        </section>
      ) : activePlace && (
        <section className="rpg-window city-detail-window absolute inset-x-0 bottom-0 z-40 mx-auto max-h-[78dvh] w-full overflow-y-auto rounded-t-3xl border border-white/15 bg-[#09120d]/95 p-4 pb-[max(20px,env(safe-area-inset-bottom))] shadow-[0_-18px_60px_rgba(0,0,0,.65)] backdrop-blur-xl sm:max-w-2xl sm:rounded-3xl sm:bottom-5">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25 sm:hidden" />
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div>
                <h2 className="text-lg font-black leading-tight">{activePlace.title}</h2>
                <p className="mt-1 text-xs text-white/55">{activePlace.subtitle}</p>
              </div>
            </div>
            <button onClick={() => setActiveId(null)} aria-label="Закрити" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5"><X className="h-5 w-5" /></button>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-white/75">{activePlace.description}</p>
        </section>
      )}
      {activeId !== 'gameclub' && activeId !== 'cafe' && activeId !== 'shop' && activeId !== 'market' && activeId !== 'restaurant' && activeId !== 'hospital' && activeId !== 'railway' && activeId !== 'warehouse' && activeId !== 'amber' && <CityChat />}
    </main>
  );
};
