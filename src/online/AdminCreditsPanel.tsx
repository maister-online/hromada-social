import React, { useState } from 'react';
import { collection, doc, getDoc, getDocs, limit, query, runTransaction, where, type DocumentSnapshot } from 'firebase/firestore';
import { Search, ShieldCheck, X, Coins } from 'lucide-react';
import { db } from './firebase';
import { FairytaleFrameOverlay } from '../components/FairytaleUI';

const ADMIN_UID = 'OEa7oSbZ4YPWrrmES88xc8qQoPZ2';

type PlayerTarget = { uid: string; name: string; credits: number };

interface AdminCreditsPanelProps {
  adminUid: string;
  onClose: () => void;
}

export const AdminCreditsPanel: React.FC<AdminCreditsPanelProps> = ({ adminUid, onClose }) => {
  const [searchText, setSearchText] = useState('');
  const [amount, setAmount] = useState('50000');
  const [target, setTarget] = useState<PlayerTarget | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  if (adminUid !== ADMIN_UID) return null;

  const selectMyAccount = async () => {
    if (busy) return;
    setBusy(true); setError(''); setMessage(''); setTarget(null);
    try {
      const playerDoc = await getDoc(doc(db, 'players', adminUid));
      if (!playerDoc.exists()) throw new Error('Твій профіль гравця не знайдено в хмарі.');
      const profile = playerDoc.data();
      const saveSnap = await getDoc(doc(db, 'players', adminUid, 'saves', 'main'));
      if (!saveSnap.exists() || !saveSnap.data().state) {
        throw new Error('У твоєму акаунті ще немає хмарного збереження. Спочатку зайди в гру та створи збереження.');
      }
      const saveState = saveSnap.data().state as { credits?: number };
      setTarget({
        uid: adminUid,
        name: typeof profile.displayName === 'string' ? profile.displayName : 'Мій акаунт',
        credits: Number.isFinite(saveState.credits) ? Number(saveState.credits) : 0,
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Не вдалося завантажити твій акаунт.');
    } finally { setBusy(false); }
  };

  const findPlayer = async (event: React.FormEvent) => {
    event.preventDefault();
    const term = searchText.trim();
    if (!term || busy) return;
    setBusy(true); setError(''); setMessage(''); setTarget(null);
    try {
      let playerDoc: DocumentSnapshot | null = null;

      // UID lookup is exact and avoids scanning the player directory.
      const byUid = await getDoc(doc(db, 'players', term));
      if (byUid.exists()) {
        playerDoc = byUid;
      } else {
        // Try an exact nickname match first.
        const exactMatches = await getDocs(query(
          collection(db, 'players'),
          where('displayName', '==', term),
          limit(3),
        ));
        if (exactMatches.size > 1) {
          throw new Error('Знайдено кілька гравців із таким ніком. Введи UID потрібного акаунта.');
        }
        playerDoc = exactMatches.docs[0] ?? null;

        // Firestore string equality is case-sensitive. If exact search fails,
        // fall back to a case-insensitive partial nickname match.
        if (!playerDoc) {
          const allPlayers = await getDocs(collection(db, 'players'));
          const normalizedTerm = term.toLocaleLowerCase('uk-UA');
          const nicknameMatches = allPlayers.docs.filter((candidate) => {
            const nickname = candidate.data().displayName;
            return typeof nickname === 'string'
              && nickname.trim().toLocaleLowerCase('uk-UA').includes(normalizedTerm);
          });

          if (nicknameMatches.length > 1) {
            throw new Error('Знайдено кілька схожих імен. Введи точний нік або UID гравця.');
          }
          playerDoc = nicknameMatches[0] ?? null;
        }
      }
      if (!playerDoc) throw new Error('Гравця не знайдено. Перевір нік або UID.');
      const profile = playerDoc.data();
      const saveSnap = await getDoc(doc(db, 'players', playerDoc.id, 'saves', 'main'));
      if (!saveSnap.exists() || !saveSnap.data().state) {
        throw new Error('У цього гравця ще немає хмарного збереження.');
      }
      const saveState = saveSnap.data().state as { credits?: number };
      setTarget({
        uid: playerDoc.id,
        name: typeof profile.displayName === 'string' ? profile.displayName : 'Гравець',
        credits: Number.isFinite(saveState.credits) ? Number(saveState.credits) : 0,
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Не вдалося знайти гравця.');
    } finally { setBusy(false); }
  };

  const grantCredits = async () => {
    if (!target || busy) return;
    const value = Number(amount);
    if (!Number.isSafeInteger(value) || value < 1) {
      setError('Вкажи додатне ціле число кредитів.');
      return;
    }
    setBusy(true); setError(''); setMessage('');
    try {
      const saveRef = doc(db, 'players', target.uid, 'saves', 'main');
      const nextBalance = await runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(saveRef);
        if (!snapshot.exists()) throw new Error('Хмарне збереження гравця не знайдено.');
        const data = snapshot.data();
        const state = data.state as Record<string, unknown> | undefined;
        if (!state || typeof state !== 'object') throw new Error('Структура збереження гравця некоректна.');
        const current = typeof state.credits === 'number' && Number.isFinite(state.credits) ? state.credits : 0;
        const next = current + value;
        if (!Number.isSafeInteger(next)) throw new Error('Сума перевищує безпечний числовий ліміт. Введи меншу суму.');
        const revision = Number.isSafeInteger(data.revision) && data.revision >= 0 ? data.revision : 0;
        transaction.update(saveRef, { state: { ...state, credits: next }, revision: revision + 1 });
        return next;
      });
      setTarget((current) => current ? { ...current, credits: nextBalance } : current);
      setMessage(`Зараховано ${value.toLocaleString('uk-UA')} кредитів гравцю ${target.name}. Новий баланс: ${nextBalance.toLocaleString('uk-UA')}.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Firebase відхилив нарахування. Перевір права адміністратора.');
    } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-[190] flex items-center justify-center bg-black/45 p-3 text-white" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-label="Адмін-панель нарахування кредитів"
        onClick={(event) => event.stopPropagation()}
        className="admin-credits-window relative flex
        <FairytaleFrameOverlay /> max-h-[88dvh] w-[min(460px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-amber-300/30 bg-[#10170f] shadow-[0_24px_90px_rgba(0,0,0,.85)]">
        <header className="flex items-center justify-between border-b border-white/10 bg-amber-950/25 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-black tracking-wider text-amber-200"><ShieldCheck className="h-5 w-5" /> АДМІНІСТРУВАННЯ</div>
          <button type="button" onClick={onClose} aria-label="Закрити" className="rounded-lg bg-white/10 p-2"><X className="h-4 w-4" /></button>
        </header>
        <div className="space-y-4 overflow-y-auto p-4">
          <p className="text-xs leading-relaxed text-white/55">Пошук за точним ігровим ніком або UID. Зміна балансу виконується в хмарному збереженні та захищена правилами Firebase.</p>
          <button type="button" onClick={selectMyAccount} disabled={busy}
            className="w-full rounded-xl border border-amber-300/40 bg-amber-950/35 px-3 py-3 text-xs font-black text-amber-100 disabled:opacity-50">
            {busy ? 'ЗАВАНТАЖЕННЯ…' : 'ОБРАТИ МІЙ АКАУНТ'}
          </button>
          <form onSubmit={findPlayer} className="space-y-2">
            <label className="block text-xs font-bold text-white/70">Гравець</label>
            <div className="flex gap-2">
              <input value={searchText} onChange={(event) => setSearchText(event.target.value)} maxLength={128}
                placeholder="Наприклад, NAZAR 0111" className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/35 px-3 py-3 text-sm outline-none focus:border-amber-300" />
              <button disabled={busy || !searchText.trim()} className="flex items-center gap-2 rounded-xl bg-emerald-700 px-3 text-xs font-black disabled:opacity-50"><Search className="h-4 w-4" />ЗНАЙТИ</button>
            </div>
          </form>
          {target && <div className="rounded-xl border border-white/10 bg-white/[.04] p-3">
            <div className="text-xs text-white/50">Знайдений акаунт</div>
            <div className="mt-1 break-all font-bold">{target.name}</div>
            <div className="mt-1 break-all text-[10px] text-white/35">UID: {target.uid}</div>
            <div className="mt-3 flex items-center justify-between"><span className="text-xs text-white/55">Поточний баланс</span><b className="text-lg text-amber-200">₴ {target.credits.toLocaleString('uk-UA')}</b></div>
          </div>}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-white/70">Скільки додати (будь-яка додатна ціла сума)</label>
            <input type="number" min="1" step="1" value={amount} onChange={(event) => setAmount(event.target.value)}
              className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-3 text-sm outline-none focus:border-amber-300" />
            <button type="button" onClick={grantCredits} disabled={busy || !target}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300/30 bg-amber-700 px-4 py-3 text-sm font-black disabled:opacity-50">
              <Coins className="h-4 w-4" />{busy ? 'ОБРОБКА…' : 'НАРАХУВАТИ КРЕДИТИ'}
            </button>
          </div>
          {error && <p role="alert" className="rounded-lg border border-rose-400/25 bg-rose-950/30 p-3 text-xs text-rose-200">{error}</p>}
          {message && <p role="status" className="rounded-lg border border-emerald-400/25 bg-emerald-950/30 p-3 text-xs leading-relaxed text-emerald-200">{message}<span className="mt-1 block text-emerald-100/70">Щоб оновити баланс у грі, перезавантаж гру на пристрої гравця.</span></p>}
        </div>
      </section>
    </div>
  );
};
