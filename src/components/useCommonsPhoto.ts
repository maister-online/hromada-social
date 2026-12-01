import { useEffect, useRef, useState } from 'react';

const memoryCache = new Map<string, Promise<string | null>>();

async function searchCommons(query: string, strict = false): Promise<string | null> {
  const key = query.trim().toLowerCase();
  if (!key || key.startsWith('museum-only:')) return null;
  if (memoryCache.has(key)) return memoryCache.get(key)!;

  const request = (async () => {
    try {
      const params = new URLSearchParams({
        action: 'query',
        generator: 'search',
        gsrsearch: query,
        gsrnamespace: '6',
        gsrlimit: '30',
        gsrwhat: 'text',
        prop: 'imageinfo',
        iiprop: 'url|size|extmetadata',
        iiurlwidth: '900',
        format: 'json',
        origin: '*',
      });
      const response = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`);
      if (!response.ok) return null;
      const data = await response.json();
      const pages = Object.values(data?.query?.pages ?? {}) as Array<any>;
      // Generic style/category words must not make an unrelated image look relevant.
      const stop = new Set([
        'antique','historical','history','museum','collection','object','objects','find','finds',
        'photo','image','old','rare','metal','detecting','detector','the','and','with','photograph',
        'artifact','artifacts','relic','relics','numismatic','obverse','reverse','ancient','modern',
        'brass','iron','steel','metallic','vintage','rusty','rusted','damaged','broken','recovered',
        'archaeological','archaeology','equipment','military','historical','polish','poland',
        'european','silver','gold','golden','small','large','antique','hand','tool','utensil',
        'kitchenware','collectible','collectibles','insignia','accessory','accessories'
      ]);
      const terms = [...new Set(key.split(/[^a-z0-9а-яіїєґ]+/i)
        .filter((term) => term.length > 2 && !stop.has(term)))];
      if (!terms.length) return null;

      const candidates = pages.map((page) => {
        const info = page?.imageinfo?.[0];
        if (!info) return null;
        const mime = String(info.mime ?? '');
        const url = String(info.thumburl || info.url || '');
        if (!url || (mime && !mime.startsWith('image/')) || mime.includes('svg') || /\.svg(?:\?|$)/i.test(url)) return null;
        const width = Number(info.thumbwidth || info.width || 0);
        const height = Number(info.thumbheight || info.height || 0);
        if (width && height && (width < 240 || height < 160)) return null;
        const title = String(page.title ?? '').replace(/^File:/i, '').toLowerCase().replace(/[_-]+/g, ' ');
        const meta = info.extmetadata ?? {};
        const description = [meta.ImageDescription?.value, meta.ObjectName?.value, meta.Categories?.value]
          .map((value) => String(value ?? '').replace(/<[^>]*>/g, ' ').toLowerCase())
          .join(' ');
        const titleMatches = terms.filter((term) => title.includes(term)).length;
        const descriptionMatches = terms.filter((term) => description.includes(term)).length;
        const totalMatches = new Set([
          ...terms.filter((term) => title.includes(term)),
          ...terms.filter((term) => description.includes(term))
        ]).size;
        const ratio = width && height ? width / height : 1;
        const composition = ratio >= 0.45 && ratio <= 3.2 ? 1 : 0;
        // A candidate must match the actual item, not merely words like "antique" or "metal".
        const relevant = strict
          ? (terms.length >= 2 ? titleMatches >= 2 || (titleMatches >= 1 && descriptionMatches >= 1) : titleMatches >= 1)
          : terms.length === 1
            ? titleMatches >= 1 || descriptionMatches >= 2
            : (titleMatches >= 1 && totalMatches >= 2) || descriptionMatches >= 3;
        if (!relevant) return null;
        const score = titleMatches * 10 + descriptionMatches * 2 + composition + Math.min(1, width * height / 2000000);
        return { url, score, titleMatches, totalMatches };
      }).filter((item): item is { url: string; score: number; titleMatches: number; totalMatches: number } => Boolean(item));

      candidates.sort((a, b) => b.score - a.score || b.totalMatches - a.totalMatches || b.titleMatches - a.titleMatches);
      return candidates[0]?.url ?? null;
    } catch {
      return null;
    }
  })();
  memoryCache.set(key, request);
  const result = await request;
  if (!result) memoryCache.delete(key);
  return result;
}

export function useCommonsPhoto(query: string, fallbackQueries: string[] = [], strict = false) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const terms = (strict ? [query] : [query, ...fallbackQueries]).map((term) => term.trim()).filter(Boolean);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: '320px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    setSrc(null);
    setFailed(false);
    setAttempt(0);
    return () => { cancelled = true; };
  }, [visible, query, fallbackQueries.join('|')]);

  useEffect(() => {
    if (!visible || attempt >= terms.length) {
      if (visible && terms.length && attempt >= terms.length) setFailed(true);
      return;
    }
    let cancelled = false;
    searchCommons(terms[attempt], strict).then((url) => {
      if (cancelled) return;
      if (url) setSrc(url);
      else setAttempt((current) => current + 1);
    });
    return () => { cancelled = true; };
  }, [visible, attempt, query, fallbackQueries.join('|'), strict]);

  const retry = () => {
    setSrc(null);
    setAttempt((current) => current + 1);
  };

  return { ref, src, failed, retry };
}
