import { useEffect, useRef, useState } from 'react';

const memoryCache = new Map<string, Promise<string | null>>();

async function searchCommons(query: string): Promise<string | null> {
  const key = query.trim().toLowerCase();
  if (!key) return null;
  if (memoryCache.has(key)) return memoryCache.get(key)!;

  const request = (async () => {
    try {
      const params = new URLSearchParams({
        action: 'query',
        generator: 'search',
        gsrsearch: query,
        gsrnamespace: '6',
        gsrlimit: '20',
        gsrwhat: 'text',
        prop: 'imageinfo',
        iiprop: 'url|size',
        iiurlwidth: '800',
        format: 'json',
        origin: '*',
      });
      const response = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`);
      if (!response.ok) return null;
      const data = await response.json();
      const pages = Object.values(data?.query?.pages ?? {}) as Array<any>;
      const terms = key.split(/[^a-z0-9а-яіїєґ]+/i).filter((term) => term.length > 2);
      const candidates = pages
        .map((page) => {
          const info = page?.imageinfo?.[0];
          if (!info) return null;
          const mime = String(info.mime ?? '');
          const url = String(info.thumburl || info.url || '');
          if (!url || (mime && !mime.startsWith('image/')) || mime.includes('svg') || /\.svg(?:\?|$)/i.test(url)) return null;
          const width = Number(info.thumbwidth || info.width || 0);
          const height = Number(info.thumbheight || info.height || 0);
          if (width && height && (width < 140 || height < 100)) return null;
          const title = String(page.title ?? '').replace(/^File:/i, '').toLowerCase();
          const matches = terms.filter((term) => title.includes(term)).length;
          const ratio = width && height ? width / height : 1;
          const composition = ratio >= 0.55 && ratio <= 2.8 ? 1 : 0;
          return { url, score: matches * 2 + composition + Math.min(2, width * height / 1000000) };
        })
        .filter((item): item is { url: string; score: number } => Boolean(item))
        .sort((a, b) => b.score - a.score);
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

export function useCommonsPhoto(query: string, fallbackQueries: string[] = []) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const terms = [query, ...fallbackQueries].map((term) => term.trim()).filter(Boolean);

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
    searchCommons(terms[attempt]).then((url) => {
      if (cancelled) return;
      if (url) setSrc(url);
      else setAttempt((current) => current + 1);
    });
    return () => { cancelled = true; };
  }, [visible, attempt, query, fallbackQueries.join('|')]);

  const retry = () => {
    setSrc(null);
    setAttempt((current) => current + 1);
  };

  return { ref, src, failed, retry };
}
