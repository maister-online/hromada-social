import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword, GoogleAuthProvider, signInAnonymously,
  linkWithCredential, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword,
  signInWithPopup, signOut, updateProfile, type AuthCredential, type User,
} from 'firebase/auth';
import { doc, getDoc, runTransaction, serverTimestamp, setDoc } from 'firebase/firestore';
import type { SaveState } from '../game/types';
import { auth, db } from './firebase';

type OnlineContextValue = {
  user: User;
  displayName: string;
  saveStatus: string;
  saveGame: (state: SaveState, options?: { overwriteConflict?: boolean }) => Promise<boolean>;
  loadGame: () => Promise<SaveState | null>;
  getCloudRevision: () => number;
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
  if (code.includes('unauthorized-domain')) return 'Цей домен ще не дозволений у Firebase Authentication.';
  if (code.includes('popup-closed-by-user')) return 'Вхід скасовано. Можеш спробувати ще раз.';
  if (code.includes('popup-blocked')) return 'Браузер заблокував вікно входу. Дозволь спливаючі вікна для цього сайту та спробуй ще раз.';
  if (code.includes('account-exists-with-different-credential')) return 'Ця електронна пошта вже використовується іншим способом входу. Увійди у свій наявний ігровий акаунт і підключи цей сервіс у профілі.';
  if (code.includes('operation-not-allowed')) return 'Цей спосіб входу ще не ввімкнений у Firebase Authentication.';
  return (error as Error)?.message || 'Не вдалося виконати дію.';
}

const AuthScreen: React.FC<{ onNicknameReady: (name: string) => void }> = ({ onNicknameReady }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showEmailAuth, setShowEmailAuth] = useState(false);
  const [pendingGoogleCredential, setPendingGoogleCredential] = useState<AuthCredential | null>(null);
  const [pendingGoogleEmail, setPendingGoogleEmail] = useState('');
  const [linkPassword, setLinkPassword] = useState('');

  const playAsGuest = async () => {
    if (busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await signInAnonymously(auth);
    } catch (caught) {
      setError(friendlyAuthError(caught));
    } finally { setBusy(false); }
  };

  const signInWithGoogle = async () => {
    if (busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (caught) {
      const code = (caught as { code?: string })?.code ?? '';
      if (code.includes('account-exists-with-different-credential')) {
        const credential = GoogleAuthProvider.credentialFromError(caught as Parameters<typeof GoogleAuthProvider.credentialFromError>[0]);
        const emailFromGoogle = (caught as { customData?: { email?: string } }).customData?.email ?? '';
        if (credential && emailFromGoogle) {
          setPendingGoogleCredential(credential);
          setPendingGoogleEmail(emailFromGoogle);
          setError('Для цієї пошти вже є ігровий акаунт із паролем. Уведи пароль від гри один раз, щоб безпечно прив’язати Google і зберегти весь прогрес.');
        } else setError(friendlyAuthError(caught));
      } else setError(friendlyAuthError(caught));
    } finally { setBusy(false); }
  };

  const linkGoogleToExistingAccount = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!pendingGoogleCredential || !pendingGoogleEmail || busy) return;
    setBusy(true); setError('');
    try {
      const existing = await signInWithEmailAndPassword(auth, pendingGoogleEmail, linkPassword);
      await linkWithCredential(existing.user, pendingGoogleCredential);
      const name = existing.user.displayName?.trim() || pendingGoogleEmail.split('@')[0];
      await setDoc(doc(db, 'players', existing.user.uid), {
        displayName: name, email: existing.user.email ?? pendingGoogleEmail, lastSeenAt: serverTimestamp(),
      }, { merge: true });
      setPendingGoogleCredential(null);
      setPendingGoogleEmail('');
      setLinkPassword('');
      setNotice('Google успішно прив’язано до твого наявного ігрового акаунта.');
    } catch (caught) { setError(friendlyAuthError(caught)); }
    finally { setBusy(false); }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      if (mode === 'register') {
        const cleanName = nickname.trim().replace(/\\s+/g, ' ').slice(0, 24);
        if (cleanName.length < 2) throw new Error('Введи ігровий псевдонім (від 2 символів).');
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(credential.user, { displayName: cleanName });
        await setDoc(doc(db, 'players', credential.user.uid), {
          displayName: cleanName, email: credential.user.email ?? email.trim(),
          createdAt: serverTimestamp(), lastSeenAt: serverTimestamp(),
        }, { merge: true });
        onNicknameReady(cleanName);
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
      // The auth-state listener swaps this entire screen for the game.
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
        {!showEmailAuth && error && <p role="alert" className="mb-3 rounded-lg border border-rose-400/20 bg-rose-950/30 px-3 py-2 text-xs text-rose-200">{error}</p>}
        {!showEmailAuth && notice && <p role="status" className="mb-3 rounded-lg border border-emerald-400/20 bg-emerald-950/30 px-3 py-2 text-xs text-emerald-200">{notice}</p>}
        {!showEmailAuth && <button type="button" disabled={busy} onClick={playAsGuest} className="mb-3 w-full rounded-xl border border-emerald-300/30 bg-emerald-700 px-4 py-4 text-base font-black tracking-wide text-white shadow-lg disabled:opacity-50">{busy ? 'Підключення…' : 'ГРАТИ БЕЗ РЕЄСТРАЦІЇ'}</button>}
        {showEmailAuth && <>
          <div className="mb-5 grid grid-cols-2 rounded-xl border border-white/10 bg-black/30 p-1">
            <button type="button" onClick={() => { setMode('login'); setError(''); }} className={`rounded-lg px-3 py-2 text-sm font-bold ${mode === 'login' ? 'bg-emerald-700 text-white' : 'text-white/55'}`}>Увійти</button>
            <button type="button" onClick={() => { setMode('register'); setError(''); }} className={`rounded-lg px-3 py-2 text-sm font-bold ${mode === 'register' ? 'bg-emerald-700 text-white' : 'text-white/55'}`}>Реєстрація</button>
          </div>
          <form onSubmit={submit} className="space-y-3">
            {mode === 'register' && <label className="block text-xs text-white/65">Ігровий псевдонім
              <input value={nickname} onChange={(event) => setNickname(event.target.value)} maxLength={24} minLength={2} autoComplete="nickname" required className="mt-1 w-full rounded-xl border border-white/15 bg-black/35 px-3 py-3 text-sm text-white outline-none focus:border-emerald-400" placeholder="Наприклад, ПоліськийРибалка" />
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
  
        </>}
        {showEmailAuth && mode === 'login' && <button type="button" disabled={busy} onClick={resetPassword} className="mt-4 w-full text-center text-xs text-emerald-300 underline underline-offset-4">Забув пароль?</button>}
        {mode === 'login' && !pendingGoogleCredential && <>
          <div className="my-4 flex items-center gap-3 text-[10px] text-white/35"><span className="h-px flex-1 bg-white/10" />АБО<span className="h-px flex-1 bg-white/10" /></div>
          <button type="button" disabled={busy} onClick={signInWithGoogle} className="flex w-full items-center justify-center gap-3 rounded-xl border border-white/20 bg-white px-4 py-3 text-sm font-bold text-[#202124] shadow-lg disabled:opacity-50">
            <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.01 13.22l7.98 6.19C11.92 13.72 17.48 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 37.98 46.98 31.8 46.98 24.55Z"/><path fill="#FBBC05" d="M9.99 28.59A14.4 14.4 0 0 1 9.22 24c0-1.59.27-3.13.76-4.59L2.01 13.22A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.58 10.78l7.41-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.14 1.44-4.89 2.3-8.18 2.3-6.52 0-12.08-4.22-14.01-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>
            {busy ? 'Підключення…' : 'Увійти через Google'}
          </button>
        </>}
        {!showEmailAuth && !pendingGoogleCredential && <button type="button" onClick={() => { setShowEmailAuth(true); setError(''); }} className="mt-4 w-full text-center text-xs text-white/55 underline underline-offset-4">У мене вже є акаунт або хочу зареєструватися через пошту</button>}
        {showEmailAuth && <button type="button" onClick={() => { setShowEmailAuth(false); setError(''); }} className="mt-3 w-full text-center text-xs text-white/55 underline underline-offset-4">Назад до простого входу</button>}
        {pendingGoogleCredential && <form onSubmit={linkGoogleToExistingAccount} className="mt-4 space-y-2 rounded-xl border border-amber-300/25 bg-amber-950/20 p-3">
          <p className="text-xs leading-relaxed text-amber-100">Акаунт уже існує: <b>{pendingGoogleEmail}</b>. Підтверди пароль від гри, щоб прив’язати Google без створення другого профілю.</p>
          <input type="password" value={linkPassword} onChange={event => setLinkPassword(event.target.value)} autoComplete="current-password" required minLength={6} placeholder="Пароль від ігрового акаунта" className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-3 text-sm text-white outline-none focus:border-emerald-400" />
          <button type="submit" disabled={busy} className="w-full rounded-xl bg-amber-600 px-4 py-3 text-sm font-black text-white disabled:opacity-50">{busy ? 'Прив’язуємо…' : 'ПІДТВЕРДИТИ Й ПРИВ’ЯЗАТИ GOOGLE'}</button>
        </form>}
        <p className="mt-5 text-center text-[10px] leading-relaxed text-white/35">Псевдонім бачать інші гравці. Пароль нікому не показується.</p>
      </section>
    </main>
  );
};

const NicknameSetup: React.FC<{ onSave: (name: string) => Promise<void> }> = ({ onSave }) => {
  const [nickname, setNickname] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const clean = nickname.trim().replace(/\\s+/g, ' ').slice(0, 24);
    if (clean.length < 2) { setError('Псевдонім має містити щонайменше 2 символи.'); return; }
    setBusy(true); setError('');
    try { await onSave(clean); } catch (reason) { setError(friendlyAuthError(reason)); }
    finally { setBusy(false); }
  };
  return <main className="fixed inset-0 z-[300] flex min-h-[100dvh] items-center justify-center bg-[#050a08] px-4 py-8 text-white">
    <section className="w-full max-w-md rounded-3xl border border-emerald-300/20 bg-[#09140e]/95 p-6 shadow-2xl">
      <div className="text-center text-[10px] font-bold tracking-[.3em] text-emerald-300">ПРОФІЛЬ ГРАВЦЯ</div>
      <h1 className="mt-3 text-center text-2xl font-black">Обери псевдонім</h1>
      <p className="mt-2 text-center text-sm text-white/60">Саме це ім’я бачитимуть інші гравці в чаті та грі. Електронна пошта їм не показується.</p>
      <form onSubmit={submit} className="mt-6 space-y-3">
        <input value={nickname} onChange={e => setNickname(e.target.value)} maxLength={24} minLength={2} required autoComplete="nickname" placeholder="Твій ігровий псевдонім" className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-3 text-sm text-white outline-none focus:border-emerald-400" />
        {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-emerald-700 px-4 py-3 text-sm font-black disabled:opacity-50">{busy ? 'Зберігаємо…' : 'ЗБЕРЕГТИ ПСЕВДОНІМ І УВІЙТИ'}</button>
      </form>
    </section>
  </main>;
};

export const OnlineGameProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [authResolved, setAuthResolved] = useState(false);
  const [needsNickname, setNeedsNickname] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');
  // Revision read from Firestore; a stale device may never overwrite a newer cloud save.
  const cloudRevisionRef = React.useRef(0);
  const saveQueueRef = React.useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;
    let authRequest = 0;
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      const requestId = ++authRequest;
      if (!nextUser) {
        if (!active) return;
        setUser(null);
        setDisplayName('');
        setNeedsNickname(false);
        setAuthResolved(true);
        return;
      }

      // Let a previously authenticated player enter immediately. A Firestore
      // profile lookup must never hold the whole game behind a network request.
      const localNameKey = `polissia_player_name_${nextUser.uid}`;
      let cachedName = '';
      try { cachedName = localStorage.getItem(localNameKey)?.trim() || ''; } catch { /* storage may be unavailable */ }
      const authName = nextUser.displayName?.trim() || '';
      const emailName = nextUser.email?.split('@')[0] || '';
      const initialName = authName || cachedName;
      const hasNickname = Boolean(initialName && initialName.toLowerCase() !== emailName.toLowerCase());

      if (!active) return;
      setUser(nextUser);
      setDisplayName(initialName);
      setNeedsNickname(!hasNickname);
      setAuthResolved(true);

      // Profile reads/writes are background best-effort work. The game can
      // continue from local storage if Firestore is offline or temporarily slow.
      void (async () => {
        let resolvedName = initialName;
        try {
          const profile = await getDoc(doc(db, 'players', nextUser.uid));
          const savedName = profile.exists() && typeof profile.data().displayName === 'string'
            ? profile.data().displayName.trim() : '';
          if (savedName && savedName.toLowerCase() !== emailName.toLowerCase()) {
            resolvedName = savedName;
          }
        } catch { /* Offline profile lookup is non-blocking. */ }

        if (!active || requestId !== authRequest) return;
        // A nickname entered while this background lookup was pending is newer
        // than the profile response, so never replace it with stale server data.
        try {
          const latestLocalName = localStorage.getItem(localNameKey)?.trim() || '';
          if (latestLocalName && latestLocalName !== initialName) resolvedName = latestLocalName;
        } catch { /* optional local profile cache */ }
        if (resolvedName && resolvedName.toLowerCase() !== emailName.toLowerCase()) {
          setDisplayName(resolvedName);
          setNeedsNickname(false);
          try { localStorage.setItem(localNameKey, resolvedName); } catch { /* optional local profile cache */ }
        }

        const profileName = resolvedName || emailName || 'Гравець';
        void setDoc(doc(db, 'players', nextUser.uid), {
          displayName: profileName, email: nextUser.email ?? '',
          photoURL: nextUser.photoURL ?? '', lastSeenAt: serverTimestamp(),
        }, { merge: true }).catch(() => {
          // Profile sync will be retried on a later authenticated session.
        });
      })();
    });
    return () => { active = false; unsubscribe(); };
  }, []);

  const saveNickname = useCallback(async (name: string) => {
    const current = auth.currentUser;
    if (!current) throw new Error('Сесія завершилася. Увійди ще раз.');
    // Persist the nickname locally first so profile setup can finish offline.
    try { localStorage.setItem(`polissia_player_name_${current.uid}`, name); } catch { /* local profile cache is optional */ }
    void updateProfile(current, { displayName: name }).catch(() => {
      // The local nickname remains available if Firebase Auth is temporarily offline.
    });
    void setDoc(doc(db, 'players', current.uid), {
      displayName: name, email: current.email ?? '', lastSeenAt: serverTimestamp(),
    }, { merge: true }).catch(() => {
      // The profile sync is best-effort and will be retried on a later session.
    });
    setDisplayName(name);
    setNeedsNickname(false);
  }, []);

  const saveGame = useCallback(async (state: SaveState, options?: { overwriteConflict?: boolean }) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return false;

    // Serialize this tab's writes so overlapping autosaves cannot race each other.
    const operation = saveQueueRef.current.then(async () => {
      const saveRef = doc(db, 'players', currentUser.uid, 'saves', 'main');
      const expectedRevision = cloudRevisionRef.current;
      try {
        const result = await runTransaction(db, async (transaction) => {
          const snapshot = await transaction.get(saveRef);
          const remoteRevision = snapshot.exists() && Number.isSafeInteger(snapshot.data().revision)
            ? snapshot.data().revision as number
            : 0;

          // Another device (or session) has saved since this device last loaded.
          // Refuse to overwrite it; the player's local save remains untouched.
          if (remoteRevision !== expectedRevision && !options?.overwriteConflict) {
            return { saved: false as const, revision: remoteRevision };
          }

          // A conflict can only be overwritten when the player explicitly confirmed
          // restoring the preserved local snapshot in the recovery dialog.
          const nextRevision = remoteRevision + 1;
          transaction.set(saveRef, {
            state,
            revision: nextRevision,
            updatedAt: serverTimestamp(),
            schemaVersion: 1,
          }, { merge: true });
          return { saved: true as const, revision: nextRevision };
        });

        if (!result.saved) {
          // Keep the rejected local snapshot separately so a later reload cannot erase it.
          try {
            localStorage.setItem('polissia_fishing_save_conflict_v1', JSON.stringify({
              state,
              uid: currentUser.uid,
              detectedAt: Date.now(),
              cloudRevision: result.revision,
            }));
          } catch { /* The primary local save and its backup remain the fallback. */ }
          setSaveStatus('Конфлікт збережень: локальний прогрес збережено на пристрої. Хмара має новішу версію.');
          return false;
        }

        cloudRevisionRef.current = result.revision;
        setSaveStatus('Збережено в хмарі');
        return true;
      } catch (error) {
        console.error('Cloud save failed:', error);
        // Keep the exact failed snapshot for automatic recovery on the next launch.
        try {
          localStorage.setItem('polissia_fishing_save_conflict_v1', JSON.stringify({
            state,
            uid: currentUser.uid,
            detectedAt: Date.now(),
            cloudRevision: cloudRevisionRef.current,
          }));
        } catch { /* The local primary save remains the fallback. */ }
        setSaveStatus('Не вдалося зберегти онлайн');
        return false;
      }
    });

    saveQueueRef.current = operation.then(() => undefined, () => undefined);
    return operation;
  }, []);

  const loadGame = useCallback(async (): Promise<SaveState | null> => {
    if (!auth.currentUser) return null;
    try {
      let timeoutId: ReturnType<typeof setTimeout> | undefined;
      const snapshot = await Promise.race([
        getDoc(doc(db, 'players', auth.currentUser.uid, 'saves', 'main')),
        new Promise<never>((_, reject) => {
          timeoutId = setTimeout(() => reject(new Error('Cloud save lookup timed out')), 8000);
        }),
      ]).finally(() => {
        if (timeoutId !== undefined) clearTimeout(timeoutId);
      });
      if (!snapshot.exists()) {
        cloudRevisionRef.current = 0;
        return null;
      }

      const data = snapshot.data();
      cloudRevisionRef.current = Number.isSafeInteger(data.revision) && data.revision >= 0
        ? data.revision
        : 0;
      const state = data.state;
      return state && typeof state === 'object' && 'equippedRodId' in state ? state as SaveState : null;
    } catch (error) {
      console.error('Cloud load failed:', error);
      setSaveStatus('Не вдалося завантажити онлайн-збереження');
      throw error;
    }
  }, []);

  const getCloudRevision = useCallback(() => cloudRevisionRef.current, []);
  const signOutGame = useCallback(() => signOut(auth), []);
  const value = useMemo(() => user && !needsNickname
    ? ({ user, displayName, saveStatus, saveGame, loadGame, getCloudRevision, signOutGame }) : null,
    [user, needsNickname, displayName, saveStatus, saveGame, loadGame, getCloudRevision, signOutGame]);

  // Three exclusive states: loading, authentication/profile setup, or the game.
  if (!authResolved) return <div className="fixed inset-0 z-[400] flex items-center justify-center bg-[#050a08] text-sm font-bold text-emerald-200">Підключення до сервера гри…</div>;
  if (!user) return <AuthScreen onNicknameReady={(name) => {
    const current = auth.currentUser;
    if (current) setUser(current);
    setDisplayName(name);
    setNeedsNickname(false);
    setAuthResolved(true);
  }} />;
  if (needsNickname) return <NicknameSetup onSave={saveNickname} />;
  if (!value) return null;
  return <OnlineContext.Provider value={value}>{children}</OnlineContext.Provider>;
};

export function useOnlineGame(): OnlineContextValue {
  const value = useContext(OnlineContext);
  if (!value) throw new Error('useOnlineGame must be used inside OnlineGameProvider');
  return value;
}
