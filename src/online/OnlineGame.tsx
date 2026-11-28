import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword, onAuthStateChanged, sendPasswordResetEmail,
  signInWithEmailAndPassword, signOut, updateProfile, type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import type { SaveState } from '../game/types';
import { auth, db } from './firebase';

type OnlineContextValue = {
  user: User;
  displayName: string;
  saveStatus: string;
  saveGame: (state: SaveState) => Promise<boolean>;
  loadGame: () => Promise<SaveState | null>;
  signOutGame: () => Promise<void>;
};
const OnlineContext = createContext<OnlineContextValue | null>(null);

function friendlyAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  if (code.includes('email-already-in-use')) return 'Ця пошта вже зареєстрована. Увійди в акаунт.';
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) return 'Неправильна пошта або пароль.';
  if (code.includes('weak-password')) return 'Пароль має містити щонайменше 6 символів.';
  if (code.includes('invalid-email')) return 'Перевір адресу електронної пошти.';
  if (code.includes('too-many-requests')) return 'Забагато спроб. Спробуй трохи пізніше.';
  if (code.includes('network-request-failed')) return 'Немає з’єднання з інтернетом.';
  return (error as Error)?.message || 'Не вдалося виконати дію.';
}

const AuthScreen: React.FC = () => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      if (mode === 'register') {
        const cleanName = nickname.trim().replace(/\s+/g, ' ').slice(0, 24);
        if (cleanName.length < 2) throw new Error('Введи ігрове ім’я (від 2 символів).');
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(credential.user, { displayName: cleanName });
        await setDoc(doc(db, 'players', credential.user.uid), {
          displayName: cleanName, email: credential.user.email ?? email.trim(),
          createdAt: serverTimestamp(), lastSeenAt: serverTimestamp(),
        }, { merge: true });
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (caught) { setError(friendlyAuthError(caught)); }
    finally { setBusy(false); }
  };

  const resetPassword = async () => {
    if (!email.trim()) { setError('Спочатку введи електронну пошту.'); return; }
    setBusy(true); setError(''); setNotice('');
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setNotice('Лист для відновлення пароля надіслано. Перевір пошту.');
    } catch (caught) { setError(friendlyAuthError(caught)); }
    finally { setBusy(false); }
  };

  return (
    <main className="fixed inset-0 z-[300] flex min-h-[100dvh] items-center justify-center overflow-y-auto bg-[#050a08] px-4 py-8 text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,rgba(20,100,61,.35),transparent_55%),linear-gradient(140deg,#07130d,#050807_60%,#10180f)]" />
      <section className="relative w-full max-w-md rounded-3xl border border-emerald-300/20 bg-[#09140e]/95 p-6 shadow-[0_25px_90px_rgba(0,0,0,.65)] backdrop-blur-xl">
        <div className="mb-6 text-center">
          <div className="text-[10px] font-bold tracking-[.35em] text-emerald-300">ОНЛАЙН-ГРА ПОЛІССЯ</div>
          <h1 className="mt-2 text-3xl font-black tracking-widest">ДИКЕ ПОЛІССЯ</h1>
          <p className="mt-2 text-xs text-white/55">Увійди, щоб зберігати прогрес і грати з іншими</p>
        </div>
        <div className="mb-5 grid grid-cols-2 rounded-xl border border-white/10 bg-black/30 p-1">
          <button type="button" onClick={() => { setMode('login'); setError(''); }} className={`rounded-lg px-3 py-2 text-sm font-bold ${mode === 'login' ? 'bg-emerald-700 text-white' : 'text-white/55'}`}>Увійти</button>
          <button type="button" onClick={() => { setMode('register'); setError(''); }} className={`rounded-lg px-3 py-2 text-sm font-bold ${mode === 'register' ? 'bg-emerald-700 text-white' : 'text-white/55'}`}>Реєстрація</button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          {mode === 'register' && <label className="block text-xs text-white/65">Ігрове ім’я
            <input value={nickname} onChange={(event) => setNickname(event.target.value)} maxLength={24} minLength={2} autoComplete="nickname" required className="mt-1 w-full rounded-xl border border-white/15 bg-black/35 px-3 py-3 text-sm text-white outline-none focus:border-emerald-400" placeholder="Наприклад, Рибалка Полісся" />
          </label>}
          <label className="block text-xs text-white/65">Електронна пошта
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required className="mt-1 w-full rounded-xl border border-white/15 bg-black/35 px-3 py-3 text-sm text-white outline-none focus:border-emerald-400" placeholder="name@example.com" />
          </label>
          <label className="block text-xs text-white/65">Пароль
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={6} required className="mt-1 w-full rounded-xl border border-white/15 bg-black/35 px-3 py-3 text-sm text-white outline-none focus:border-emerald-400" placeholder="Не менше 6 символів" />
          </label>
          {error && <p role="alert" className="rounded-lg border border-rose-400/20 bg-rose-950/30 px-3 py-2 text-xs text-rose-200">{error}</p>}
          {notice && <p className="rounded-lg border border-emerald-400/20 bg-emerald-950/30 px-3 py-2 text-xs text-emerald-200">{notice}</p>}
          <button disabled={busy} type="submit" className="w-full rounded-xl border border-emerald-300/30 bg-emerald-700 px-4 py-3 text-sm font-black tracking-wide text-white shadow-lg disabled:opacity-50">{busy ? 'Зачекай…' : mode === 'login' ? 'УВІЙТИ В ГРУ' : 'СТВОРИТИ АКАУНТ'}</button>
        </form>
        {mode === 'login' && <button type="button" disabled={busy} onClick={resetPassword} className="mt-4 w-full text-center text-xs text-emerald-300 underline underline-offset-4">Забув пароль?</button>}
        <p className="mt-5 text-center text-[10px] leading-relaxed text-white/35">Прогрес прив’язується до твого акаунта. Не передавай пароль іншим гравцям.</p>
      </section>
    </main>
  );
};

export const OnlineGameProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState('');

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      // Keep one clean transition: loading -> login OR loading -> game.
      setLoading(true);
      let name = '';
      if (nextUser) {
        const fallbackName = nextUser.displayName || nextUser.email?.split('@')[0] || 'Рибалка';
        name = fallbackName;
        try {
          const profile = await getDoc(doc(db, 'players', nextUser.uid));
          if (profile.exists() && typeof profile.data().displayName === 'string') name = profile.data().displayName;
          else await setDoc(doc(db, 'players', nextUser.uid), {
            displayName: fallbackName, email: nextUser.email ?? '',
            createdAt: serverTimestamp(), lastSeenAt: serverTimestamp(),
          }, { merge: true });
        } catch { /* Profile sync is optional; authentication must still complete. */ }
      }
      if (!active) return;
      setUser(nextUser);
      setDisplayName(name);
      setLoading(false);
    });
    return () => { active = false; unsubscribe(); };
  }, []);

  const saveGame = useCallback(async (state: SaveState) => {
    if (!auth.currentUser) return false;
    try {
      await setDoc(doc(db, 'players', auth.currentUser.uid, 'saves', 'main'), {
        state, updatedAt: serverTimestamp(), schemaVersion: 1,
      }, { merge: true });
      setSaveStatus('Збережено в хмарі'); return true;
    } catch (error) {
      console.error('Cloud save failed:', error); setSaveStatus('Не вдалося зберегти онлайн'); return false;
    }
  }, []);

  const loadGame = useCallback(async (): Promise<SaveState | null> => {
    if (!auth.currentUser) return null;
    try {
      const snapshot = await getDoc(doc(db, 'players', auth.currentUser.uid, 'saves', 'main'));
      const state = snapshot.exists() ? snapshot.data().state : null;
      return state && typeof state === 'object' && 'equippedRodId' in state ? state as SaveState : null;
    } catch (error) {
      console.error('Cloud load failed:', error); setSaveStatus('Не вдалося завантажити онлайн-збереження'); return null;
    }
  }, []);

  const signOutGame = useCallback(() => signOut(auth), []);
  const value = useMemo(() => user ? ({ user, displayName, saveStatus, saveGame, loadGame, signOutGame }) : null, [user, displayName, saveStatus, saveGame, loadGame, signOutGame]);
  if (loading) return <div className="fixed inset-0 flex items-center justify-center bg-[#050a08] text-sm font-bold text-emerald-200">Підключення до сервера гри…</div>;
  if (!user || !value) return <AuthScreen />;
  return <OnlineContext.Provider value={value}>{children}</OnlineContext.Provider>;
};

export function useOnlineGame(): OnlineContextValue {
  const value = useContext(OnlineContext);
  if (!value) throw new Error('useOnlineGame must be used inside OnlineGameProvider');
  return value;
}
