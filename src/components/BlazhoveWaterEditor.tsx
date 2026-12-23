import { useMemo, useRef, useState } from 'react';

type Point = { x: number; y: number };

type Props = { imageUrl?: string; locationTitle?: string; filePrefix?: string; initialPoints?: Point[] };

export default function BlazhoveWaterEditor({ imageUrl, locationTitle = 'Блажове · Блакитний розлом', filePrefix = 'blazhove', initialPoints = [] }: Props) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [points, setPoints] = useState<Point[]>(() => initialPoints.map(point => ({ ...point })));
  const [showHelp, setShowHelp] = useState(true);
  const [copied, setCopied] = useState(false);
  const [selectedPoint, setSelectedPoint] = useState<number | null>(null);
  const draggingPointRef = useRef<number | null>(null);
  const [imageRatio, setImageRatio] = useState('768 / 1344');

  const polygon = useMemo(() => points.map(p => `${p.x.toFixed(5)},${p.y.toFixed(5)}`).join(' '), [points]);

  function addPoint(event: React.PointerEvent<HTMLDivElement>) {
    if (!imageRef.current) return;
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
    const x = (event.clientX - left) / renderedW;
    const y = (event.clientY - top) / renderedH;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    setPoints(prev => [...prev, { x, y }]);
    setSelectedPoint(null);
  }

  function updatePointFromPointer(index: number, event: React.PointerEvent<SVGCircleElement>) {
    if (!imageRef.current || draggingPointRef.current !== index) return;
    const rect = imageRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    setPoints(prev => prev.map((point, i) => i === index ? { x, y } : point));
  }

  async function copyCoordinates() {
    const result = `// ${locationTitle} — межа водойми (нормалізовані координати 0..1)\nwaterPolyUV: [\n${points.map(p => `  [${p.x.toFixed(5)}, ${p.y.toFixed(5)}],`).join('\n')}\n],`;
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
    } catch {
      const blob = new Blob([result], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filePrefix}-water-coordinates.txt`;
      a.click();
      URL.revokeObjectURL(url);
      setCopied(true);
    }
  }

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col bg-black text-white" style={{ touchAction: 'none' }}>
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/20 bg-[#101820] p-2">
        <div className="min-w-0">
          <div className="text-sm font-bold">Редактор меж водойми · {locationTitle}</div>
          <div className="text-xs text-white/70">Точок: {points.length} · Натискай по краю води</div>
        </div>
        <button className="rounded bg-white/15 px-3 py-2 text-sm" onClick={() => setShowHelp(v => !v)}>Інструкція</button>
      </div>
      {showHelp && <div className="shrink-0 bg-sky-950 px-3 py-2 text-xs leading-relaxed">Перевір синю заливку: вона має покривати тільки воду, не берег і не будівлі. Торкнися краю, щоб додати точку; перетягни жовтий маркер, щоб уточнити контур. Початкові точки для цієї локації вже задані за фото — перевір і підправ їх.</div>}
      <div className="relative min-h-0 flex-1 overflow-hidden bg-black">
        <div className="absolute inset-0 flex items-center justify-center" onPointerDown={addPoint}>
          {imageUrl ? (
            <div className="relative max-h-full max-w-full" style={{ aspectRatio: imageRatio, height: '100%', width: 'auto' }}>
              <img ref={imageRef} src={imageUrl} alt={`Фото локації ${locationTitle}`} draggable={false} onLoad={event => setImageRatio(`${event.currentTarget.naturalWidth} / ${event.currentTarget.naturalHeight}`)} className="h-full w-full pointer-events-none select-none" />
              <svg className="pointer-events-auto absolute inset-0 h-full w-full" viewBox="0 0 1 1" preserveAspectRatio="none">
                {points.length > 1 && <polygon points={polygon} fill="rgba(0,190,255,.20)" stroke="#ffe45c" strokeWidth=".003" vectorEffect="non-scaling-stroke" pointerEvents="none" />}
                {points.map((p, i) => <g key={i}><circle cx={p.x} cy={p.y} r={selectedPoint === i ? '.014' : '.009'} fill={selectedPoint === i ? '#ff7b38' : '#ffdf38'} stroke="#111" strokeWidth=".002" vectorEffect="non-scaling-stroke" onPointerDown={event => { event.stopPropagation(); event.currentTarget.setPointerCapture(event.pointerId); draggingPointRef.current = i; setSelectedPoint(i); }} onPointerMove={event => updatePointFromPointer(i, event)} onPointerUp={event => { event.stopPropagation(); draggingPointRef.current = null; }} onPointerCancel={() => { draggingPointRef.current = null; }} onClick={event => { event.stopPropagation(); setSelectedPoint(i); }} /><text x={p.x + .012} y={p.y - .012} fill="white" stroke="#111" strokeWidth=".003" paintOrder="stroke" fontSize=".022" pointerEvents="none">{i + 1}</text></g>)}
              </svg>
            </div>
          ) : <div className="p-4 text-red-300">Фото локації не передано редактору.</div>}
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-white/20 bg-[#101820] p-2">
        <button className="rounded bg-white/15 px-3 py-2 text-sm" onClick={() => { setPoints(p => p.slice(0, -1)); setSelectedPoint(null); }} disabled={!points.length}>Скасувати останню</button>
        <button className="rounded bg-white/15 px-3 py-2 text-sm" onClick={() => { if (selectedPoint !== null) setPoints(p => p.filter((_, i) => i !== selectedPoint)); setSelectedPoint(null); }} disabled={selectedPoint === null}>Видалити вибрану</button>
        <button className="rounded bg-white/15 px-3 py-2 text-sm" onClick={() => setPoints([])} disabled={!points.length}>Очистити</button>
        <button className="rounded bg-white/15 px-3 py-2 text-sm" onClick={() => setPoints(initialPoints.map(point => ({ ...point })))} disabled={!initialPoints.length}>Відновити початковий контур</button>
        <button className="ml-auto rounded bg-sky-700 px-3 py-2 text-sm font-bold disabled:opacity-40" onClick={copyCoordinates} disabled={points.length < 6}>Зберегти координати</button>
        <span className="w-full text-xs text-white/70">{copied ? 'Координати скопійовано або завантажено у файл.' : selectedPoint !== null ? `Вибрана точка ${selectedPoint + 1}: перетягни маркер або видали його.` : 'Торкнися маркера, щоб вибрати й пересунути його. Потрібно щонайменше 6 точок.'}</span>
      </div>
    </div>
  );
}
