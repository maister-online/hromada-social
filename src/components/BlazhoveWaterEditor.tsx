import { useMemo, useRef, useState } from 'react';

type Point = { x: number; y: number };
type Props = { imageUrl?: string; locationTitle?: string; filePrefix?: string; initialPoints?: Point[] };

export default function BlazhoveWaterEditor({ imageUrl, locationTitle = 'Блажове · Блакитний розлом', filePrefix = 'blazhove', initialPoints = [] }: Props) {
  const imageRef = useRef<HTMLImageElement>(null);
  const storageKey = `polissia-water-editor:${filePrefix}:v1`;
  const [points, setPoints] = useState<Point[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.every((p) => Number.isFinite(p?.x) && Number.isFinite(p?.y))) return parsed;
      }
    } catch { /* use provided starting points */ }
    return initialPoints.map(point => ({ ...point }));
  });
  const [showHelp, setShowHelp] = useState(true);
  const [status, setStatus] = useState('');
  const [selectedPoint, setSelectedPoint] = useState<number | null>(null);
  const draggingPointRef = useRef<number | null>(null);
  const [imageRatio, setImageRatio] = useState('768 / 1344');

  const polygon = useMemo(() => points.map(p => `${p.x.toFixed(5)},${p.y.toFixed(5)}`).join(' '), [points]);

  function getImagePoint(clientX: number, clientY: number): Point | null {
    if (!imageRef.current) return null;
    const rect = imageRef.current.getBoundingClientRect();
    const img = imageRef.current;
    const naturalRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = rect.width / rect.height;
    let renderedW = rect.width;
    let renderedH = rect.height;
    if (boxRatio > naturalRatio) renderedW = rect.height * naturalRatio;
    else renderedH = rect.width / naturalRatio;
    const left = rect.left + (rect.width - renderedW) / 2;
    const top = rect.top + (rect.height - renderedH) / 2;
    const x = (clientX - left) / renderedW;
    const y = (clientY - top) / renderedH;
    if (x < 0 || x > 1 || y < 0 || y > 1) return null;
    return { x, y };
  }

  function addPoint(event: React.PointerEvent<HTMLDivElement>) {
    const point = getImagePoint(event.clientX, event.clientY);
    if (!point) return;
    setPoints(prev => [...prev, point]);
    setSelectedPoint(null);
    setStatus('Точку додано. Не забудь зберегти координати.');
  }

  function updatePointFromPointer(index: number, event: React.PointerEvent<SVGCircleElement>) {
    if (draggingPointRef.current !== index) return;
    const point = getImagePoint(event.clientX, event.clientY);
    if (!point) return;
    setPoints(prev => prev.map((p, i) => i === index ? point : p));
    setStatus('Контур змінено. Натисни «Зберегти координати».');
  }

  async function saveCoordinates() {
    if (points.length < 3) {
      setStatus('Потрібно щонайменше 3 точки, щоб утворити межу водойми.');
      return;
    }
    const data = {
      location: filePrefix,
      title: locationTitle,
      coordinateSystem: 'normalized-image-uv',
      points: points.map(p => [Number(p.x.toFixed(6)), Number(p.y.toFixed(6))]),
      savedAt: new Date().toISOString(),
    };
    const json = JSON.stringify(data, null, 2);
    try {
      localStorage.setItem(storageKey, JSON.stringify(points));
      setStatus('Координати збережено на цьому пристрої. Вони завантажаться тут наступного разу.');
    } catch {
      setStatus('Не вдалося зберегти в пам’яті браузера — завантаж JSON-файл нижче.');
    }
    try {
      await navigator.clipboard.writeText(json);
      setStatus('Збережено на пристрої та скопійовано JSON координат.');
    } catch {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filePrefix}-water-coordinates.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatus(prev => prev + ' JSON-файл завантажено.');
    }
  }

  function restoreSavedOrInitial() {
    try {
      localStorage.removeItem(storageKey);
    } catch { /* ignore unavailable storage */ }
    setPoints(initialPoints.map(point => ({ ...point })));
    setSelectedPoint(null);
    setStatus('Початкові точки відновлено. Збережені координати в браузері очищено.');
  }

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col bg-black text-white" style={{ touchAction: 'none' }}>
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/20 bg-[#101820] p-2">
        <div className="min-w-0">
          <div className="text-sm font-bold">Редактор меж водойми · {locationTitle}</div>
          <div className="text-xs text-white/70">Точок: {points.length} · Додавай і пересувай точки пальцем</div>
        </div>
        <button className="rounded bg-white/15 px-3 py-2 text-sm" onClick={() => setShowHelp(v => !v)}>Інструкція</button>
      </div>
      {showHelp && <div className="shrink-0 bg-sky-950 px-3 py-2 text-xs leading-relaxed">Торкнися фото, щоб додати точку на межі води. Перетягни маркер, щоб пересунути. Вибери маркер і натисни «Видалити вибрану», щоб прибрати його. Синя заливка показує створений полігон. «Зберегти координати» записує їх у пам’ять цього браузера та копіює/завантажує JSON.</div>}
      <div className="relative min-h-0 flex-1 overflow-hidden bg-black">
        <div className="absolute inset-0 flex items-center justify-center" onPointerDown={addPoint}>
          {imageUrl ? (
            <div className="relative max-h-full max-w-full" style={{ aspectRatio: imageRatio, height: '100%', width: 'auto' }}>
              <img ref={imageRef} src={imageUrl} alt={`Фото локації ${locationTitle}`} draggable={false} onLoad={event => setImageRatio(`${event.currentTarget.naturalWidth} / ${event.currentTarget.naturalHeight}`)} className="h-full w-full pointer-events-none select-none" />
              <svg className="pointer-events-auto absolute inset-0 h-full w-full" viewBox="0 0 1 1" preserveAspectRatio="none">
                {points.length > 2 && <polygon points={polygon} fill="rgba(0,190,255,.20)" stroke="#ffe45c" strokeWidth=".003" vectorEffect="non-scaling-stroke" pointerEvents="none" />}
                {points.map((p, i) => <g key={i}><circle cx={p.x} cy={p.y} r={selectedPoint === i ? '.014' : '.009'} fill={selectedPoint === i ? '#ff7b38' : '#ffdf38'} stroke="#111" strokeWidth=".002" vectorEffect="non-scaling-stroke" onPointerDown={event => { event.stopPropagation(); event.currentTarget.setPointerCapture(event.pointerId); draggingPointRef.current = i; setSelectedPoint(i); }} onPointerMove={event => updatePointFromPointer(i, event)} onPointerUp={event => { event.stopPropagation(); draggingPointRef.current = null; }} onPointerCancel={() => { draggingPointRef.current = null; }} onClick={event => { event.stopPropagation(); setSelectedPoint(i); }} /><text x={p.x + .012} y={p.y - .012} fill="white" stroke="#111" strokeWidth=".003" paintOrder="stroke" fontSize=".022" pointerEvents="none">{i + 1}</text></g>)}
              </svg>
            </div>
          ) : <div className="p-4 text-red-300">Фото локації не передано редактору.</div>}
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-white/20 bg-[#101820] p-2">
        <button className="rounded bg-white/15 px-3 py-2 text-sm" onClick={() => { setPoints(p => p.slice(0, -1)); setSelectedPoint(null); setStatus('Останню точку видалено.'); }} disabled={!points.length}>Скасувати останню</button>
        <button className="rounded bg-white/15 px-3 py-2 text-sm" onClick={() => { if (selectedPoint !== null) setPoints(p => p.filter((_, i) => i !== selectedPoint)); setSelectedPoint(null); setStatus('Вибрану точку видалено.'); }} disabled={selectedPoint === null}>Видалити вибрану</button>
        <button className="rounded bg-white/15 px-3 py-2 text-sm" onClick={() => { setPoints([]); setSelectedPoint(null); setStatus('Контур очищено. Торкайся фото, щоб поставити точки.'); }}>Очистити</button>
        <button className="rounded bg-white/15 px-3 py-2 text-sm" onClick={restoreSavedOrInitial}>Скинути контур</button>
        <button className="ml-auto rounded bg-sky-700 px-3 py-2 text-sm font-bold disabled:opacity-40" onClick={saveCoordinates} disabled={points.length < 3}>Зберегти координати</button>
        <span className="w-full text-xs text-white/80">{status || (selectedPoint !== null ? `Вибрана точка ${selectedPoint + 1}: перетягни або видали її.` : 'Натискай по фото для додавання точок. Мінімум 3 точки.')}</span>
      </div>
    </div>
  );
}
