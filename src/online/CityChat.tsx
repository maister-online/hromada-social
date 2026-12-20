import React, { useEffect, useRef, useState } from 'react';
import {
  addDoc, collection, limit, onSnapshot, orderBy, query,
  Timestamp,
} from 'firebase/firestore';
import { MessageCircle, Send, X, Trophy } from 'lucide-react';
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
  type?: 'text' | 'showcase';
  showcase?: { itemId: string; itemName: string; rarity: 'epic' | 'legendary'; value: number; weightKg: number; conditionPct: number; foundDay: number; category: string };
};

const CHAT_LIFETIME_MS = 20 * 60 * 1000;

export const CityChat: React.FC<{ embedded?: boolean; hidden?: boolean; externalTrigger?: boolean }> = ({ embedded = false, hidden = false, externalTrigger = false }) => {
  const { user, displayName } = useOnlineGame();
  const [open, setOpen] = useState(embedded);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [clockNow, setClockNow] = useState(() => Date.now());
  const listRef = useRef<HTMLDivElement | null>(null);
  const lastShowcaseAt = useRef(0);
  const lastMessageAttemptAt = useRef(0);

  useEffect(() => {
    if (embedded) return;
    const openChat = () => setOpen(true);
    window.addEventListener('polissia:open-chat', openChat);
    return () => window.removeEventListener('polissia:open-chat', openChat);
  }, [embedded]);

  useEffect(() => {
    if (!open || hidden) return;
    setClockNow(Date.now());
    // Message expiry is shown in whole minutes; a 15-second refresh is
    // sufficient and avoids waking the closed chat every second.
    const clock = window.setInterval(() => setClockNow(Date.now()), 15_000);
    return () => window.clearInterval(clock);
  }, [open, hidden]);

  // Firebase слухає чат лише тоді, коли вікно відкрите і не перекрите іншим меню.
  // Завантажуємо останні 30 повідомлень замість 60.
  useEffect(() => {
    if (!open || hidden) return;
    setLoadingMessages(true);
    const chatQuery = query(collection(db, 'cityChat'), orderBy('createdAt', 'desc'), limit(30));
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
      setLoadingMessages(false);
    }, (reason) => {
      console.error('City chat listener:', reason);
      setLoadingMessages(false);
      const code = (reason as { code?: string })?.code ?? 'unknown';
      setError(`Не вдалося завантажити чат [${code}]: ${(reason as Error)?.message ?? 'Перевір доступ до Firestore.'}`);
    });
  }, [open, hidden, user.uid]);

  // Старі повідомлення приховуються за expiresAt; фізичне видалення має виконувати Firestore TTL.
  // Це прибирає регулярні клієнтські запити getDocs і deleteDoc від кожного гравця.

  useEffect(() => {
    const publishShowcase = async (event: Event) => {
      const detail = (event as CustomEvent<ChatMessage['showcase']>).detail;
      if (!detail || !['epic', 'legendary'].includes(detail.rarity)) return;
      if (!user?.uid) {
        setError('Увійди в акаунт, щоб похвалитися знахідкою.');
        setOpen(true);
        window.dispatchEvent(new CustomEvent('polissia:showcase-result', { detail: { ok: false, message: 'Увійди в акаунт, щоб опублікувати знахідку.' } }));
        return;
      }
      if (Date.now() - lastShowcaseAt.current < 30_000) {
        setError('Похвалитися знахідкою можна раз на 30 секунд.');
        setOpen(true);
        window.dispatchEvent(new CustomEvent('polissia:showcase-result', { detail: { ok: false, message: 'Почекай 30 секунд перед наступною публікацією.' } }));
        return;
      }
      lastShowcaseAt.current = Date.now();
      setError('');
      setOpen(true);
      try {
        const candidateName = (displayName || user.displayName || user.email?.split('@')[0] || 'Гравець').trim().replace(/\s+/g, ' ').slice(0, 24);
        const safeName = candidateName.length >= 2 ? candidateName : 'Гравець';
        const now = Timestamp.now();
        await addDoc(collection(db, 'cityChat'), {
          uid: user.uid, name: safeName, photoURL: user.photoURL ?? '',
          text: detail.rarity === 'legendary' ? 'Знайшов легендарну річ!' : 'Знайшов епічну річ!',
          type: 'showcase', showcase: detail, createdAt: now,
          expiresAt: Timestamp.fromMillis(now.toMillis() + CHAT_LIFETIME_MS),
        });
        setError('Знахідку опубліковано в загальному чаті.');
        window.dispatchEvent(new CustomEvent('polissia:showcase-result', { detail: { ok: true, message: 'Знахідку опубліковано в загальному чаті!' } }));
      } catch (reason) {
        console.error('Chat showcase:', reason);
        const code = (reason as { code?: string })?.code ?? 'unknown';
        const message = code === 'permission-denied'
          ? 'Firestore заборонив публікацію (permission-denied). Перевір, чи актуальні правила cityChat опубліковані у Firebase.'
          : `Не вдалося опублікувати [${code}]: ${reason instanceof Error ? reason.message : String(reason)}`;
        setError(message);
        window.dispatchEvent(new CustomEvent('polissia:showcase-result', { detail: { ok: false, message } }));
      }
    };
    window.addEventListener('polissia:showcase-loot', publishShowcase);
    return () => window.removeEventListener('polissia:showcase-loot', publishShowcase);
  }, [displayName, user]);

  useEffect(() => {
    if (open && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [open, messages.length]);

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    const text = draft.trim().slice(0, 500);
    if (!text || sending) return;
    const attemptAt = Date.now();
    if (attemptAt - lastMessageAttemptAt.current < 2_000) {
      setError('Зачекай дві секунди перед наступним повідомленням.');
      return;
    }
    lastMessageAttemptAt.current = attemptAt;
    setSending(true);
    setError('');
    try {
      const safeName = (displayName || user.displayName || user.email?.split('@')[0] || 'Гравець')
        .trim().replace(/\s+/g, ' ').slice(0, 24) || 'Гравець';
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
      {loadingMessages && <p className="py-8 text-center text-xs text-amber-100/70">Завантаження повідомлень…</p>}
      {!loadingMessages && !error && messages.length === 0 && <p className="dp-explanatory-copy py-8 text-center text-xs text-white/70">Поки що повідомлень немає. Напиши першим!</p>}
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
              {message.showcase ? (
                <div className={`mt-2 overflow-hidden rounded-xl border p-3 ${message.showcase.rarity === 'legendary' ? 'border-amber-300/70 bg-gradient-to-br from-amber-950/90 via-yellow-950/60 to-[#17271b]' : 'border-fuchsia-300/60 bg-gradient-to-br from-fuchsia-950/80 via-purple-950/50 to-[#17271b]'}`}>
                  <div className="mb-2 flex items-center gap-2">
                    <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${message.showcase.rarity === 'legendary' ? 'bg-amber-300/20 text-amber-200' : 'bg-fuchsia-300/20 text-fuchsia-200'}`}><Trophy className="h-5 w-5" /></div>
                    <div className="min-w-0"><div className={`text-[9px] font-black uppercase tracking-[.18em] ${message.showcase.rarity === 'legendary' ? 'text-amber-200' : 'text-fuchsia-200'}`}>{message.showcase.rarity === 'legendary' ? 'ЛЕГЕНДАРНА ЗНАХІДКА' : 'ЕПІЧНА ЗНАХІДКА'}</div><div className="break-words text-sm font-black text-white">{message.showcase.itemName}</div></div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[10px] text-white/80">
                    <span>💰 Ціна: ₴ {message.showcase.value}</span>
                    <span>⚖️ Вага: {message.showcase.weightKg < 1 ? `${Math.round(message.showcase.weightKg * 1000)} г` : `${message.showcase.weightKg.toFixed(2)} кг`}</span>
                    <span>🛠️ Стан: {message.showcase.conditionPct}%</span>
                    <span>📅 Знахідка: день {message.showcase.foundDay}</span>
                  </div>
                  <div className="mt-2 text-right text-[9px] font-bold text-white/55">ПОЛІССЯ · МЕТАЛОШУКАЧ</div>
                </div>
              ) : <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-white/95">{message.text}</p>}
              <div className="mt-1 text-right text-[8px] text-amber-100/50">{(() => { const expiry = message.expiresAt?.toMillis() ?? (date ? date.getTime() + CHAT_LIFETIME_MS : 0); const left = Math.max(0, Math.ceil((expiry - clockNow) / 60000)); return left > 0 ? `Автовидалення через ${left} хв` : 'Повідомлення видаляється…'; })()}</div>
            </div>
          </div>
        );
      })}
    </div>
  );

  const composer = (
    <>
      {error && <p role="alert" className="px-3 pb-2 text-[10px] text-rose-300">{error}</p>}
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

  if (hidden || (externalTrigger && !open)) return null;

  return <div className={hidden ? 'hidden' : 'fixed bottom-[calc(112px+env(safe-area-inset-bottom))] right-3 z-[145]'}>
    {!open && !externalTrigger ? <button type="button" onClick={() => setOpen(true)} aria-label="Відкрити чат" title="Чат" className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-amber-200/70 bg-[#263b27]/95 text-amber-100 shadow-[0_6px_28px_rgba(0,0,0,.75)] backdrop-blur"><MessageCircle className="h-6 w-6" /></button> : open ?
      <section className="city-chat-window mb-2 flex h-[min(64dvh,560px)] w-[min(360px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-amber-200/30 bg-[#17271b]/95 shadow-[0_12px_50px_rgba(0,0,0,.75)] backdrop-blur-xl">
        <header className="flex items-center justify-between border-b border-white/10 bg-black/20 px-3 py-3">
          <div><div className="text-sm font-black text-white">Загальний чат Полісся</div><div className="text-[10px] text-emerald-200/80">Фото профілю · повідомлення живуть 20 хв</div></div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Закрити чат" className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5"><X className="h-4 w-4" /></button>
        </header>
        {renderMessages()}
        {composer}
      </section> : null}
  </div>;
};
