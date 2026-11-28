import React, { useEffect, useRef, useState } from 'react';
import { addDoc, collection, limit, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { MessageCircle, Send, X } from 'lucide-react';
import { db } from './firebase';
import { useOnlineGame } from './OnlineGame';

type ChatMessage = { id: string; uid: string; name: string; text: string; createdAt?: { toDate?: () => Date } | null };

export const CityChat: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const { user, displayName } = useOnlineGame();
  const [open, setOpen] = useState(embedded);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const chatQuery = query(collection(db, 'cityChat'), orderBy('createdAt', 'desc'), limit(60));
    return onSnapshot(chatQuery, (snapshot) => {
      setMessages(snapshot.docs.map((item) => ({ id: item.id, ...(item.data() as Omit<ChatMessage, 'id'>) })).reverse());
      setError('');
    }, (reason) => { console.error('City chat listener:', reason); setError('Чат недоступний. Перевір правила Firestore.'); });
  }, []);

  useEffect(() => { if (open && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight; }, [open, messages.length]);

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    const text = draft.trim().slice(0, 500);
    if (!text || sending) return;
    setSending(true); setError('');
    try {
      await addDoc(collection(db, 'cityChat'), {
        uid: user.uid,
        name: displayName.slice(0, 24),
        text, createdAt: serverTimestamp(),
      });
      setDraft('');
    } catch (reason) { console.error('City chat send:', reason); setError('Повідомлення не надіслано. Перевір правила Firestore.'); }
    finally { setSending(false); }
  };

  if (embedded) return (
    <section className="flex h-[min(52dvh,460px)] min-h-[280px] w-full flex-col overflow-hidden rounded-xl border border-emerald-200/20 bg-[#07110e]">
      <header className="flex items-center gap-2 border-b border-white/10 px-3 py-3">
        <MessageCircle className="h-4 w-4 text-emerald-300" />
        <div><div className="text-sm font-black text-white">Загальний чат Рокитного</div><div className="text-[10px] text-emerald-300/70">Повідомлення бачать усі гравці</div></div>
      </header>
      <div ref={listRef} className="flex-1 space-y-2 overflow-y-auto px-3 py-3">
        {messages.length === 0 && <p className="py-8 text-center text-xs text-white/45">Поки що повідомлень немає. Напиши першим!</p>}
        {messages.map((message) => {
          const own = message.uid === user.uid;
          const date = message.createdAt?.toDate?.();
          return <div key={message.id} className={`max-w-[92%] rounded-xl px-3 py-2 ${own ? 'ml-auto bg-emerald-900/70' : 'mr-auto bg-white/[.07]'}`}>
            <div className="flex items-center justify-between gap-3"><span className={`text-[10px] font-extrabold ${own ? 'text-emerald-200' : 'text-amber-200'}`}>{message.name || 'Гравець'}</span><span className="text-[9px] text-white/35">{date ? date.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' }) : 'щойно'}</span></div>
            <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-white/90">{message.text}</p>
          </div>;
        })}
      </div>
      {error && <p className="px-3 pb-2 text-[10px] text-rose-300">{error}</p>}
      <form onSubmit={send} className="flex gap-2 border-t border-white/10 p-2">
        <input value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={500} placeholder="Написати повідомлення…" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-xs text-white outline-none focus:border-emerald-400" />
        <button disabled={sending || !draft.trim()} type="submit" aria-label="Надіслати" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white disabled:opacity-40"><Send className="h-4 w-4" /></button>
      </form>
    </section>
  );

  return <div className="fixed bottom-[max(14px,env(safe-area-inset-bottom))] right-3 z-[180]">
    {!open ? <button type="button" onClick={() => setOpen(true)} className="flex min-h-12 items-center gap-2 rounded-full border border-emerald-200/40 bg-[#07170f]/95 px-4 text-sm font-bold text-emerald-100 shadow-[0_6px_28px_rgba(0,0,0,.65)] backdrop-blur"><MessageCircle className="h-5 w-5" /> Чат міста</button> :
      <section className="flex h-[min(64dvh,560px)] w-[min(390px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-emerald-200/30 bg-[#07110e]/95 shadow-[0_12px_50px_rgba(0,0,0,.75)] backdrop-blur-xl">
        <header className="flex items-center justify-between border-b border-white/10 bg-black/20 px-3 py-3">
          <div><div className="text-sm font-black text-white">Загальний чат Рокитного</div><div className="text-[10px] text-emerald-300/70">Повідомлення бачать усі гравці</div></div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Закрити чат" className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5"><X className="h-4 w-4" /></button>
        </header>
        <div ref={listRef} className="flex-1 space-y-2 overflow-y-auto px-3 py-3">
          {messages.length === 0 && <p className="py-8 text-center text-xs text-white/45">Поки що повідомлень немає. Напиши першим!</p>}
          {messages.map((message) => {
            const own = message.uid === user.uid;
            const date = message.createdAt?.toDate?.();
            return <div key={message.id} className={`max-w-[92%] rounded-xl px-3 py-2 ${own ? 'ml-auto bg-emerald-900/70' : 'mr-auto bg-white/[.07]'}`}>
              <div className="flex items-center justify-between gap-3"><span className={`text-[10px] font-extrabold ${own ? 'text-emerald-200' : 'text-amber-200'}`}>{message.name || 'Гравець'}</span><span className="text-[9px] text-white/35">{date ? date.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' }) : 'щойно'}</span></div>
              <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-white/90">{message.text}</p>
            </div>;
          })}
        </div>
        {error && <p className="px-3 pb-2 text-[10px] text-rose-300">{error}</p>}
        <form onSubmit={send} className="flex gap-2 border-t border-white/10 p-2">
          <input value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={500} placeholder="Написати повідомлення…" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-xs text-white outline-none focus:border-emerald-400" />
          <button disabled={sending || !draft.trim()} type="submit" aria-label="Надіслати" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white disabled:opacity-40"><Send className="h-4 w-4" /></button>
        </form>
      </section>}
  </div>;
};
