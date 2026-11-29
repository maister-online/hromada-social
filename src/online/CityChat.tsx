import React, { useEffect, useRef, useState } from 'react';
import {
  addDoc, collection, deleteDoc, getDocs, limit, onSnapshot, orderBy, query,
  Timestamp, where,
} from 'firebase/firestore';
import { MessageCircle, Send, X } from 'lucide-react';
import { db } from './firebase';
import { useOnlineGame } from './OnlineGame';

type ChatMessage = {
  id: string;
  uid: string;
  name: string;
  photoURL?: string;
  text: string;
  createdAt?: Timestamp | null;
  expiresAt?: Timestamp | null;
};

const CHAT_LIFETIME_MS = 20 * 60 * 1000;

export const CityChat: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const { user, displayName } = useOnlineGame();
  const [open, setOpen] = useState(embedded);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [clockNow, setClockNow] = useState(() => Date.now());
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const clock = window.setInterval(() => setClockNow(Date.now()), 1000);
    return () => window.clearInterval(clock);
  }, []);

  useEffect(() => {
    const chatQuery = query(collection(db, 'cityChat'), orderBy('createdAt', 'desc'), limit(60));
    return onSnapshot(chatQuery, (snapshot) => {
      const now = Date.now();
      const fresh = snapshot.docs
        .map((item) => ({ id: item.id, ...(item.data() as Omit<ChatMessage, 'id'>) }))
        .filter((message) => {
          const expiresAt = message.expiresAt?.toMillis() ?? (message.createdAt?.toMillis() ? message.createdAt.toMillis() + CHAT_LIFETIME_MS : Number.POSITIVE_INFINITY);
          return expiresAt > now;
        })
        .reverse();
      setMessages(fresh);
      setError('');
    }, (reason) => {
      console.error('City chat listener:', reason);
      setError('Чат недоступний. Перевір правила Firestore.');
    });
  }, []);

  // Expired posts are hidden immediately and physically removed when a player is online.
  useEffect(() => {
    let active = true;
    const removeExpired = async () => {
      try {
        const expiredQuery = query(collection(db, 'cityChat'), where('expiresAt', '<=', Timestamp.now()), limit(100));
        const [expiredByExpiry, expiredLegacy] = await Promise.all([
          getDocs(expiredQuery),
          getDocs(query(collection(db, 'cityChat'), where('createdAt', '<=', Timestamp.fromMillis(Date.now() - CHAT_LIFETIME_MS)), limit(100))),
        ]);
        if (!active) return;
        const expired = new Map([...expiredByExpiry.docs, ...expiredLegacy.docs].map((item) => [item.id, item]));
        if (expired.size) await Promise.all([...expired.values()].map((item) => deleteDoc(item.ref)));
      } catch (reason) {
        console.warn('Chat expiry cleanup:', reason);
      }
    };
    void removeExpired();
    const timer = window.setInterval(removeExpired, 60_000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (open && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [open, messages.length]);

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    const text = draft.trim().slice(0, 500);
    if (!text || sending) return;
    setSending(true);
    setError('');
    try {
      const safeName = (displayName || user.displayName || user.email?.split('@')[0] || 'Гравець')
        .trim().replace(/\\s+/g, ' ').slice(0, 24) || 'Гравець';
      const now = Timestamp.now();
      await addDoc(collection(db, 'cityChat'), {
        uid: user.uid,
        name: safeName,
        photoURL: user.photoURL ?? '',
        text,
        createdAt: now,
        expiresAt: Timestamp.fromMillis(now.toMillis() + CHAT_LIFETIME_MS),
      });
      setDraft('');
    } catch (reason) {
      console.error('City chat send:', reason);
      const code = (reason as { code?: string })?.code ?? 'unknown';
      const detail = reason instanceof Error ? reason.message : String(reason);
      setError(code === 'permission-denied'
        ? 'Firestore заборонив запис (permission-denied). Потрібно опублікувати актуальні firestore.rules у Firebase Console.'
        : `Не вдалося надіслати [${code}]: ${detail.slice(0, 180)}`);
    } finally {
      setSending(false);
    }
  };

  const renderMessages = () => (
    <div ref={listRef} className="flex-1 space-y-2 overflow-y-auto px-3 py-3">
      {messages.length === 0 && <p className="py-8 text-center text-xs text-white/55">Поки що повідомлень немає. Напиши першим!</p>}
      {messages.filter((message) => {
        const expiresAt = message.expiresAt?.toMillis() ?? (message.createdAt?.toMillis() ? message.createdAt.toMillis() + CHAT_LIFETIME_MS : Number.POSITIVE_INFINITY);
        return expiresAt > clockNow;
      }).map((message) => {
        const own = message.uid === user.uid;
        const date = message.createdAt?.toDate();
        return (
          <div key={message.id} className={`flex max-w-[96%] items-end gap-2 ${own ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-amber-200/60 bg-[#344b2c] text-xs font-black text-amber-100 shadow-md">
              {message.photoURL ? <img src={message.photoURL} alt={message.name} className="h-full w-full object-cover" /> : (message.name || 'Г').slice(0, 1).toUpperCase()}
            </div>
            <div className={`min-w-0 rounded-xl border px-3 py-2 shadow-md ${own ? 'border-emerald-300/25 bg-emerald-950/80' : 'border-amber-200/15 bg-[#273a27]/95'}`}>
              <div className="flex items-center justify-between gap-3">
                <span className={`truncate text-[10px] font-extrabold ${own ? 'text-emerald-200' : 'text-amber-200'}`}>{message.name || 'Гравець'}</span>
                <span className="shrink-0 text-[9px] text-white/45">{date ? date.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' }) : 'щойно'}</span>
              </div>
              <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-white/95">{message.text}</p>
              <div className="mt-1 text-right text-[8px] text-amber-100/50">{(() => { const expiry = message.expiresAt?.toMillis() ?? (date ? date.getTime() + CHAT_LIFETIME_MS : 0); const left = Math.max(0, Math.ceil((expiry - clockNow) / 60000)); return left > 0 ? `Автовидалення через ${left} хв` : 'Повідомлення видаляється…'; })()}</div>
            </div>
          </div>
        );
      })}
    </div>
  );

  const composer = (
    <>
      {error && <p className="px-3 pb-2 text-[10px] text-rose-300">{error}</p>}
      <form onSubmit={send} className="flex gap-2 border-t border-amber-200/15 p-2">
        <input value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={500} placeholder="Написати повідомлення…" className="min-w-0 flex-1 rounded-xl border border-amber-200/20 bg-[#e8ddb9] px-3 py-3 text-xs text-[#293421] outline-none focus:border-emerald-400" />
        <button disabled={sending || !draft.trim()} type="submit" aria-label="Надіслати" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-200/40 bg-[#526b35] text-white disabled:opacity-40"><Send className="h-4 w-4" /></button>
      </form>
    </>
  );

  if (embedded) return (
    <section className="city-chat-window flex h-[min(52dvh,460px)] min-h-[280px] w-full flex-col overflow-hidden rounded-xl border border-amber-200/20 bg-[#17271b]">
      <header className="flex items-center gap-2 border-b border-white/10 px-3 py-3">
        <MessageCircle className="h-4 w-4 text-amber-200" />
        <div><div className="text-sm font-black text-white">Загальний чат Полісся</div><div className="text-[10px] text-emerald-200/80">Спілкування всіх мандрівників · 20 хвилин</div></div>
      </header>
      {renderMessages()}
      {composer}
    </section>
  );

  return <div className="fixed bottom-[max(14px,env(safe-area-inset-bottom))] left-[76px] z-[125]">
    {!open ? <button type="button" onClick={() => setOpen(true)} aria-label="Відкрити чат" title="Чат" className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-200/50 bg-[#263b27]/95 text-amber-100 shadow-[0_6px_28px_rgba(0,0,0,.65)] backdrop-blur"><MessageCircle className="h-5 w-5" /></button> :
      <section className="city-chat-window mb-2 flex h-[min(64dvh,560px)] w-[min(360px,calc(100vw-92px))] flex-col overflow-hidden rounded-2xl border border-amber-200/30 bg-[#17271b]/95 shadow-[0_12px_50px_rgba(0,0,0,.75)] backdrop-blur-xl">
        <header className="flex items-center justify-between border-b border-white/10 bg-black/20 px-3 py-3">
          <div><div className="text-sm font-black text-white">Загальний чат Полісся</div><div className="text-[10px] text-emerald-200/80">Фото профілю · повідомлення живуть 20 хв</div></div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Закрити чат" className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5"><X className="h-4 w-4" /></button>
        </header>
        {renderMessages()}
        {composer}
      </section>}
  </div>;
};
