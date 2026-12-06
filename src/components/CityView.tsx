import React, { useEffect, useRef, useState } from 'react';
import { CityChat } from '../online/CityChat';
import {
  Coins, Gem, ShoppingBasket, Store, ArrowLeftRight,
  Hammer, Coffee, Warehouse, MapPin, X, ArrowUpRight,
  Hospital, Shield, TrainFront, Utensils, Trees, Gamepad2,
  Pencil, Plus, RotateCcw, Check, Trash2, Copy,
} from 'lucide-react';

type PlaceId =
  | 'market' | 'shop' | 'trade' | 'amber' | 'cafe' | 'warehouse'
  | 'hospital' | 'police' | 'railway' | 'restaurant' | 'park' | 'gameclub';

type CityPlace = {
  id: PlaceId;
  title: string;
  subtitle: string;
  description: string;
  services: string[];
  x: number;
  y: number;
  size: number;
  Icon: React.ElementType;
};

const CITY_IMAGE_URL =
  'https://raw.githubusercontent.com/maister-online/hromada-social/main/' +
  encodeURIComponent('Зроби_мега_різкість_9392a4f5_2K.jpg');
const CITY_LAYOUT_KEY = 'hromada-social-rokytne-city-layout-v1';

const DEFAULT_PLACES: CityPlace[] = [
  { id: 'market', title: 'Центральний ринок', subtitle: 'Торгівля та продукти', description: 'Міський ринок Рокитного — місце зустрічі місцевих торговців і мандрівників.', services: ['Риба, гриби та ягоди', 'Їжа й припаси', 'Бурштин і знайдені речі'], x: 45.19, y: 59.05, size: 0.8, Icon: ShoppingBasket },
  { id: 'shop', title: 'Універсальний магазин', subtitle: 'Спорядження та товари', description: 'Магазин повсякденних товарів і спорядження для подорожей Поліссям.', services: ['Продукти й одяг', 'Рибальські снасті', 'Інструменти'], x: 88.89, y: 43.91, size: 0.75, Icon: Store },
  { id: 'trade', title: 'Обмінник і ломбард', subtitle: 'Валюта та цінні речі', description: 'Тут можна буде обмінювати ігрові валюти, оцінювати та продавати знайдені цінності.', services: ['Обмін гривень і золотих монет', 'Оцінка бурштину', 'Застава й викуп речей'], x: 81.02, y: 53.98, size: 0.6, Icon: ArrowLeftRight },
  { id: 'amber', title: 'Бурштинова майстерня', subtitle: 'Обробка та оцінка', description: 'Майстерня поліських бурштинарів для роботи зі знайденим бурштином.', services: ['Сортування', 'Обробка бурштину', 'Оцінка знахідок'], x: 94.63, y: 23.96, size: 1, Icon: Hammer },
  { id: 'cafe', title: 'Кафе', subtitle: 'Їжа, відпочинок і чутки', description: 'Місце, де можна перепочити, поїсти та почути новини від місцевих.', services: ['Їжа та напої', 'Відпочинок', 'Новини й зустрічі'], x: 16.57, y: 57.64, size: 1, Icon: Coffee },
  { id: 'warehouse', title: 'Старий склад', subtitle: 'Схованки та таємні угоди', description: 'Покинутий склад на околиці міста. Тут можуть ховатися тайники та секретні персонажі.', services: ['Пошук схованок', 'Таємні угоди', 'Секретні маршрути'], x: 84.54, y: 34.59, size: 1.05, Icon: Warehouse },
  { id: 'hospital', title: 'Міська лікарня', subtitle: 'Медицина та відновлення', description: 'Міська лікарня Рокитного. Тут персонаж зможе отримати медичну допомогу та відновити сили.', services: ['Медична допомога', 'Лікування персонажа', 'Відновлення здоров’я'], x: 61.57, y: 87.12, size: 1, Icon: Hospital },
  { id: 'police', title: 'Поліцейський відділок', subtitle: 'Порядок і звернення', description: 'Відділок поліції міста. Тут можна буде повідомити про подію та отримати службові завдання.', services: ['Звернення до поліції', 'Повідомлення про події', 'Службові завдання'], x: 39.35, y: 81.55, size: 0.75, Icon: Shield },
  { id: 'railway', title: 'Залізничний вокзал', subtitle: 'Подорожі та транспорт', description: 'Міський залізничний вокзал — пункт відправлення до інших населених пунктів і локацій гри.', services: ['Залізничні подорожі', 'Вибір напрямку', 'Розклад рейсів'], x: 68.98, y: 54.74, size: 0.8, Icon: TrainFront },
  { id: 'restaurant', title: 'Ресторан', subtitle: 'Страви та замовлення', description: 'Міський ресторан, де персонаж зможе замовляти страви, харчуватися та відпочивати.', services: ['Меню страв', 'Замовлення їжі', 'Відновлення енергії'], x: 65.09, y: 66.32, size: 1, Icon: Utensils },
  { id: 'park', title: 'Міський парк', subtitle: 'Відпочинок і дозвілля', description: 'Зелена зона відпочинку в центрі Рокитного. Місце для прогулянок, зустрічей та міських подій.', services: ['Прогулянки', 'Зустрічі персонажів', 'Міські події та завдання'], x: 80.09, y: 75.14, size: 0.75, Icon: Trees },
  { id: 'gameclub', title: 'Ігровий клуб', subtitle: 'Онлайн-мініігри', description: 'Ігровий клуб із розважальними автоматами та онлайн-мінііграми. Для участі використовуються лише віртуальні ігрові гроші.', services: ['Онлайн-мініігри', 'Ігрові автомати', 'Віртуальні ігрові гроші'], x: 30.56, y: 44.66, size: 0.9, Icon: Gamepad2 },
];

interface CityViewProps {
  credits: number;
  goldCoins: number;
  amberShards: number;
  onBack: () => void;
}

function loadCityPlaces(): CityPlace[] {
  if (typeof window === 'undefined') return DEFAULT_PLACES;
  try {
    const saved = window.localStorage.getItem(CITY_LAYOUT_KEY);
    if (!saved) return DEFAULT_PLACES;
    const positions = JSON.parse(saved) as Record<string, { x: number; y: number; size?: number }>;
    return DEFAULT_PLACES.map((place) => {
      const point = positions[place.id];
      return point && Number.isFinite(point.x) && Number.isFinite(point.y)
        ? { ...place, x: Math.max(3, Math.min(97, point.x)), y: Math.max(8, Math.min(92, point.y)), size: Number.isFinite(point.size) ? Math.max(0.5, Math.min(2.5, point.size)) : place.size }
        : place;
    });
  } catch {
    return DEFAULT_PLACES;
  }
}

export const CityView: React.FC<CityViewProps> = ({ credits, goldCoins, amberShards }) => {
  const [places, setPlaces] = useState<CityPlace[]>(loadCityPlaces);
  const [activeId, setActiveId] = useState<PlaceId | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorPanelCollapsed, setEditorPanelCollapsed] = useState(false);
  const [draggingId, setDraggingId] = useState<PlaceId | null>(null);
  const [exportedCoordinates, setExportedCoordinates] = useState('');
  const mapRef = useRef<HTMLElement | null>(null);
  const activePlace = places.find((place) => place.id === activeId);

  useEffect(() => {
    try {
      const positions = Object.fromEntries(places.map(({ id, x, y, size }) => [id, { x, y, size }]));
      window.localStorage.setItem(CITY_LAYOUT_KEY, JSON.stringify(positions));
    } catch {
      // Storage may be unavailable; the current layout still works for this session.
    }
  }, [places]);

  const movePlace = (id: PlaceId, clientX: number, clientY: number) => {
    const bounds = mapRef.current?.getBoundingClientRect();
    if (!bounds || !bounds.width || !bounds.height) return;
    const x = Math.max(3, Math.min(97, ((clientX - bounds.left) / bounds.width) * 100));
    const y = Math.max(8, Math.min(92, ((clientY - bounds.top) / bounds.height) * 100));
    setPlaces((current) => current.map((place) => place.id === id ? { ...place, x, y } : place));
  };

  const addPlace = (id: PlaceId) => {
    const place = DEFAULT_PLACES.find((item) => item.id === id);
    if (!place || places.some((item) => item.id === id)) return;
    setPlaces((current) => [...current, { ...place }]);
  };

  const prepareCoordinates = () => {
    const data = {
      location: 'Місто Рокитне',
      format: 1,
      places: Object.fromEntries(places.map(({ id, x, y, size }) => [id, { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)), size: Number(size.toFixed(2)) }]))
    };
    setExportedCoordinates(JSON.stringify(data, null, 2));
  };

  const resetLayout = () => {
    setPlaces(DEFAULT_PLACES.map((place) => ({ ...place })));
    try { window.localStorage.removeItem(CITY_LAYOUT_KEY); } catch { /* ignore */ }
  };

  return (
    <main className="city-location-screen fixed inset-0 z-[95] isolate h-[100dvh] w-screen overflow-hidden bg-[#080d0b] text-white">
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

      <header className="absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-3 pt-[max(12px,env(safe-area-inset-top))] sm:p-5">
        <div className="rounded-xl border border-white/15 bg-black/60 px-3 py-2 shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-2 text-[10px] font-bold tracking-[.2em] text-emerald-200"><MapPin className="h-3.5 w-3.5" /> МІСЬКА ЛОКАЦІЯ</div>
          <h1 className="mt-0.5 text-2xl font-black tracking-wider sm:text-3xl">РОКИТНЕ</h1>
          <p className="text-[10px] text-white/70">Полісся · міський центр</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex gap-2 rounded-xl border border-white/15 bg-black/65 px-3 py-2 text-[11px] shadow-lg backdrop-blur-md">
            <span className="flex items-center gap-1 text-amber-200"><Coins className="h-3.5 w-3.5" />₴{credits}</span>
            <span className="flex items-center gap-1 text-yellow-200"><Gem className="h-3.5 w-3.5" />{goldCoins}</span>
            <span className="flex items-center gap-1 text-orange-200"><Gem className="h-3.5 w-3.5" />{amberShards}</span>
          </div>
          <button type="button" onClick={() => { setEditorOpen((open) => !open); setEditorPanelCollapsed(false); setActiveId(null); }} className="flex items-center gap-2 rounded-xl border border-emerald-200/30 bg-[#10291d]/95 px-3 py-2 text-xs font-bold text-emerald-100 shadow-lg">
            <Pencil className="h-4 w-4" /> {editorOpen ? 'Закрити редактор' : 'Редактор міста'}
          </button>
        </div>
      </header>

      <section ref={mapRef} className="absolute inset-0 z-10" aria-label="Заклади міста Рокитне">
        {places.map(({ id, title, Icon, x, y, size }) => (
          <button
            key={id}
            type="button"
            onPointerDown={(event) => {
              if (!editorOpen) return;
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              setDraggingId(id);
            }}
            onPointerMove={(event) => {
              if (editorOpen && draggingId === id) movePlace(id, event.clientX, event.clientY);
            }}
            onPointerUp={() => setDraggingId(null)}
            onPointerCancel={() => setDraggingId(null)}
            onClick={() => { if (!editorOpen) setActiveId(id); }}
            aria-label={editorOpen ? 'Перетягнути: ' + title : title}
            title={editorOpen ? 'Перетягни, щоб перемістити: ' + title : title}
            style={{ left: x + '%', top: y + '%', transform: 'translate(-50%, -50%) scale(' + size + ')', touchAction: editorOpen ? 'none' : 'auto' }}
            className={'city-location-marker absolute flex min-h-12 min-w-12 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-1 rounded-full text-emerald-50 drop-shadow-[0_3px_8px_rgba(0,0,0,.95)] ' + (editorOpen ? 'cursor-grab active:cursor-grabbing' : '') + (draggingId === id ? ' z-40' : '')}
          >
            <span className={'flex h-9 w-9 items-center justify-center rounded-full border-2 border-emerald-100 bg-[#10291d]/95 shadow-[0_0_0_4px_rgba(0,0,0,.28),0_0_18px_rgba(16,185,129,.4)] ' + (draggingId === id ? 'ring-4 ring-amber-300' : '')}>
              <Icon className="h-4 w-4" />
            </span>
            <span className="max-w-28 rounded-md border border-white/15 bg-black/75 px-2 py-1 text-center text-[9px] font-extrabold leading-tight text-white shadow-lg backdrop-blur-sm">{title}</span>
          </button>
        ))}
      </section>

      {editorOpen && !editorPanelCollapsed && (
        <aside className="absolute bottom-3 left-3 right-3 z-40 max-h-[43dvh] overflow-y-auto rounded-2xl border border-emerald-200/25 bg-[#07130d]/95 p-3 pb-[max(12px,env(safe-area-inset-bottom))] shadow-2xl backdrop-blur-xl sm:bottom-5 sm:left-5 sm:right-auto sm:w-80 sm:max-h-[70dvh]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-emerald-100">Редактор міста</h2>
              <p className="mt-0.5 text-[10px] text-white/60">Перетягуй іконки пальцем по карті</p>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setEditorPanelCollapsed(true)} title="Згорнути панель, щоб бачити карту" className="flex h-9 items-center gap-1 rounded-lg border border-emerald-200/20 bg-emerald-300/10 px-2 text-[10px] font-bold text-emerald-100"><X className="h-3.5 w-3.5" /> Згорнути</button>
              <button type="button" onClick={resetLayout} title="Повернути початкове розташування" className="flex h-9 items-center gap-1 rounded-lg border border-white/15 px-2 text-[10px] text-white/75"><RotateCcw className="h-3.5 w-3.5" /> Скинути</button>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-400/10 px-2 py-2 text-[10px] text-emerald-100"><Check className="h-3.5 w-3.5" /> Розташування автоматично зберігається на цьому пристрої</div>
          <button type="button" onClick={prepareCoordinates} className="mt-2 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-amber-200/30 bg-amber-300/10 px-3 py-2 text-xs font-bold text-amber-100"><Copy className="h-4 w-4" /> Підготувати координати для GitHub</button>
          {exportedCoordinates && (
            <div className="mt-2 rounded-lg border border-white/10 bg-black/40 p-2">
              <p className="mb-1 text-[10px] text-emerald-100">Скопіюй цей текст і надішли мені в чат. Я внесу координати у файл репозиторію.</p>
              <textarea readOnly value={exportedCoordinates} onFocus={(event) => event.currentTarget.select()} className="h-28 w-full resize-y rounded bg-black/50 p-2 font-mono text-[9px] text-white/80" aria-label="Експорт координат міста" />
              <button type="button" onClick={() => { if (navigator.clipboard?.writeText) navigator.clipboard.writeText(exportedCoordinates).catch(() => undefined); }} className="mt-2 flex min-h-9 w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white"><Copy className="h-3.5 w-3.5" /> Скопіювати текст</button>
            </div>
          )}
          <p className="mb-2 mt-3 text-[10px] font-bold uppercase tracking-wider text-white/50">Додати об'єкт</p>
          <div className="grid grid-cols-2 gap-2">
            {DEFAULT_PLACES.filter((place) => !places.some((current) => current.id === place.id)).map(({ id, title, Icon }) => (
              <button key={id} type="button" onClick={() => addPlace(id)} className="flex min-h-10 items-center gap-2 rounded-lg border border-white/10 bg-white/[.06] px-2 py-2 text-left text-[10px] font-semibold text-white/85">
                <Plus className="h-3.5 w-3.5 shrink-0 text-emerald-300" /><Icon className="h-4 w-4 shrink-0" /><span>{title}</span>
              </button>
            ))}
          </div>
          <p className="mb-2 mt-3 text-[10px] font-bold uppercase tracking-wider text-white/50">Розміщені об'єкти</p>
          <div className="space-y-1">
            {places.map(({ id, title, Icon, size }) => (
              <div key={id} className="rounded-lg bg-white/[.045] px-2 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[10px] text-white/80"><Icon className="h-3.5 w-3.5 text-emerald-200" />{title}</span>
                  <button type="button" onClick={() => setPlaces((current) => current.filter((place) => place.id !== id))} title={'Прибрати ' + title} className="rounded p-1 text-red-300/80"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
                <div className="mt-2 flex items-center gap-2 text-[10px] text-white/75">
                  <span className="shrink-0">Розмір</span>
                  <button type="button" aria-label={'Зменшити іконку: ' + title} onClick={() => setPlaces((current) => current.map((place) => place.id === id ? { ...place, size: Math.max(0.5, Math.round((place.size - 0.1) * 100) / 100) } : place))} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-lg font-black text-white active:bg-white/20">−</button>
                  <input aria-label={'Розмір іконки: ' + title} type="range" min="0.5" max="2.5" step="0.05" value={size} onChange={(event) => { const nextSize = Number(event.target.value); setPlaces((current) => current.map((place) => place.id === id ? { ...place, size: nextSize } : place)); }} className="h-8 min-w-0 flex-1 accent-emerald-400" />
                  <button type="button" aria-label={'Збільшити іконку: ' + title} onClick={() => setPlaces((current) => current.map((place) => place.id === id ? { ...place, size: Math.min(2.5, Math.round((place.size + 0.1) * 100) / 100) } : place))} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-200/30 bg-emerald-400/15 text-lg font-black text-emerald-100 active:bg-emerald-400/30">+</button>
                  <span className="w-10 shrink-0 text-right font-bold tabular-nums">{Math.round(size * 100)}%</span>
                </div>
              </div>
            ))}
          </div>
        </aside>
      )}

      {editorOpen && editorPanelCollapsed && (
        <button type="button" onClick={() => setEditorPanelCollapsed(false)} className="absolute bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-emerald-200/30 bg-[#07130d]/95 px-4 py-3 text-xs font-bold text-emerald-100 shadow-2xl backdrop-blur-xl">
          <Pencil className="h-4 w-4" /> Відкрити панель редактора
        </button>
      )}

      {!activePlace && !editorOpen && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center pb-[max(18px,env(safe-area-inset-bottom))]">
          <div className="rounded-full border border-white/15 bg-black/70 px-4 py-2 text-center text-[11px] font-semibold text-white/90 shadow-xl backdrop-blur-md">Натисни на позначку, щоб відкрити заклад</div>
        </div>
      )}

      {activePlace && !editorOpen && (
        <section className="rpg-window city-detail-window absolute inset-x-0 bottom-0 z-40 mx-auto max-h-[78dvh] w-full overflow-y-auto rounded-t-3xl border border-white/15 bg-[#09120d]/95 p-4 pb-[max(20px,env(safe-area-inset-bottom))] shadow-[0_-18px_60px_rgba(0,0,0,.65)] backdrop-blur-xl sm:max-w-2xl sm:rounded-3xl sm:bottom-5">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25 sm:hidden" />
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="location-window-icon flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amber-200/30 bg-[#382a1c] text-amber-100"><activePlace.Icon className="h-6 w-6" /></div>
              <div>
                <p className="text-[9px] font-bold tracking-[.2em] text-amber-300">ЗАКЛАД РОКИТНОГО</p>
                <h2 className="text-lg font-black leading-tight">{activePlace.title}</h2>
                <p className="mt-1 text-xs text-white/55">{activePlace.subtitle}</p>
              </div>
            </div>
            <button onClick={() => setActiveId(null)} aria-label="Закрити" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5"><X className="h-5 w-5" /></button>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-white/75">{activePlace.description}</p>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {activePlace.services.map((service) => <div key={service} className="rounded-lg border border-white/10 bg-white/[.045] px-3 py-2 text-xs text-white/75">{service}</div>)}
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-amber-200/20 pt-3">
            <span className="text-[10px] font-bold tracking-wider text-amber-300">ЛОКАЦІЯ ГОТУЄТЬСЯ</span>
            <span className="inline-flex items-center gap-1 text-[10px] text-white/45">Деталі закладу <ArrowUpRight className="h-3 w-3" /></span>
          </div>
        </section>
      )}
      <CityChat />
    </main>
  );
};
