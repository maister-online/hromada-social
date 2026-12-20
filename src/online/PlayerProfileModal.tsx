import React, { useState } from 'react';
import { Award, Backpack, BookMarked, Camera, Check, CheckCircle2, ChevronRight, Copy, Fish, MessageCircle, ScrollText, ShieldCheck, Trophy, X } from 'lucide-react';
import { GoogleAuthProvider, linkWithPopup, type User } from 'firebase/auth';
import { auth } from './firebase';
import type { SaveState } from '../game/types';
import { FISH_SPECIES, QUESTS } from '../game/data';
import { CityChat } from './CityChat';
import { JournalModal } from '../components/JournalModal';
import { AdminCreditsPanel } from './AdminCreditsPanel';

type ProfileTab = 'progress' | 'messages' | 'tasks' | 'journal';

interface PlayerProfileModalProps {
  user: User;
  displayName: string;
  gameState: SaveState;
  onOpenInventory: () => void;
  onSignOut: () => Promise<void>;
  onClose: () => void;
}

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({ user, displayName, gameState, onOpenInventory, onSignOut, onClose }) => {
  const [tab, setTab] = useState<ProfileTab>('progress');
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [linkingGoogle, setLinkingGoogle] = useState(false);
  const [accountMessage, setAccountMessage] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  const [idCopied, setIdCopied] = useState(false);
  const copyAccountId = async () => {
    try {
      await navigator.clipboard.writeText(user.uid);
      setIdCopied(true);
      window.setTimeout(() => setIdCopied(false), 2200);
    } catch {
      setAccountMessage('Не вдалося скопіювати ID автоматично. Виділи його та скопіюй вручну.');
    }
  };
  const linkGoogle = async () => {
    if (!auth.currentUser || linkingGoogle) return;
    setLinkingGoogle(true); setAccountMessage('');
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await linkWithPopup(auth.currentUser, provider);
      setAccountMessage('Google прив’язано. Тепер прогрес можна відновити через цей Google-акаунт.');
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      setAccountMessage(code.includes('credential-already-in-use') || code.includes('email-already-in-use')
        ? 'Цей Google-акаунт уже має окремий ігровий профіль. Не виходь із цього акаунта, щоб не втратити поточний прогрес.'
        : code.includes('popup-closed-by-user') ? 'Прив’язування скасовано.' : 'Не вдалося прив’язати Google. Спробуй ще раз.');
    } finally { setLinkingGoogle(false); }
  };
  const changeAccount = async () => {
    if (signingOut) return;
    const confirmed = window.confirm('Перед зміною акаунта гра збереже поточний прогрес у хмарі. Після виходу відкриється вікно входу, де можна вибрати інший акаунт. Продовжити?');
    if (!confirmed) return;
    setSigningOut(true);
    setAccountMessage('');
    try {
      await onSignOut();
    } catch (error) {
      setAccountMessage(error instanceof Error ? error.message : 'Не вдалося безпечно вийти з акаунта.');
      setSigningOut(false);
    }
  };
  const xpIntoLevel = gameState.xp % 250;
  const xpPercent = Math.min(100, Math.round((xpIntoLevel / 250) * 100));
  const completed = new Set(gameState.completedQuestIds ?? []);
  const activeQuests = QUESTS.filter((quest) => !completed.has(quest.id));
  const completedCount = completed.size;
  const discoveredCount = Object.keys(gameState.discovered ?? {}).length;
  const recordsCount = Object.keys(gameState.personalRecords ?? {}).length;
  const linkedProviders = new Set(user.providerData.map((provider) => provider.providerId));
  const googleLinked = linkedProviders.has('google.com');
  const facebookLinked = linkedProviders.has('facebook.com');
  const passwordLinked = linkedProviders.has('password');

  return (
    <div className="dp-profile-screen egypt-profile-backdrop egypt-profile-backdrop-centered fixed inset-0 z-[150] flex items-center justify-center bg-black/75 p-3 sm:p-5" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-label="Профіль гравця" onClick={(event) => event.stopPropagation()} className="rpg-window egypt-profile-window pointer-events-auto m-0 flex max-h-[min(90dvh,760px)] w-[min(420px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border text-white shadow-[0_20px_80px_rgba(0,0,0,.8)]">
        <header className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-5">
          <div className="text-xs font-black tracking-[.2em] text-emerald-300">ПРОФІЛЬ ГРАВЦЯ</div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onOpenInventory} aria-label="Відкрити рюкзак" className="flex min-h-10 items-center gap-2 rounded-xl border border-amber-300/40 bg-black/25 px-3 text-xs font-bold text-amber-100"><Backpack className="h-4 w-4" />РЮКЗАК</button>
            <button type="button" onClick={onClose} aria-label="Закрити профіль" className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10"><X className="h-5 w-5" /></button>
          </div>
        </header>

        {user.uid === 'OEa7oSbZ4YPWrrmES88xc8qQoPZ2' && <div className="border-b border-amber-300/20 bg-amber-950/30 px-4 py-3"><button type="button" onClick={() => setShowAdminPanel(true)} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-amber-300/60 bg-amber-800/70 px-4 py-3 text-sm font-black tracking-wide text-amber-50 shadow-lg"><ShieldCheck className="h-5 w-5" />АДМІН-ПАНЕЛЬ НАРАХУВАННЯ КРЕДИТІВ</button></div>}
        <div className="flex items-center gap-4 border-b border-white/10 bg-gradient-to-r from-emerald-950/70 to-[#09130e] p-4 sm:p-5">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-emerald-300/70 bg-[#13271b]">
            {user.photoURL
              ? <img src={user.photoURL} alt="Фото гравця" className="h-full w-full object-cover" />
              : <div className="flex h-full w-full items-center justify-center text-3xl font-black text-emerald-200">{(displayName || 'Г').slice(0, 1).toUpperCase()}</div>}
            <div className="absolute bottom-0 right-0 rounded-full border border-[#07110c] bg-emerald-600 p-1"><Camera className="h-3 w-3" /></div>
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-xl font-black sm:text-2xl">{displayName || 'Гравець'}</h2>
            {user.email && <div className="mt-1 break-all text-xs text-white/60">{user.email}</div>}
            <div className="mt-3 rounded-xl border border-emerald-300/35 bg-emerald-950/50 p-3 shadow-inner">
              <div className="text-[10px] font-black tracking-[.18em] text-emerald-200">ТВІЙ ОСОБИСТИЙ ID АКАУНТА</div>
              <div className="mt-2 select-all break-all rounded-lg bg-black/35 px-3 py-2 font-mono text-xs leading-relaxed text-white">{user.uid}</div>
              <button type="button" onClick={copyAccountId} className="mt-2 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-emerald-300/35 bg-emerald-700/70 px-3 py-2 text-xs font-black text-white active:scale-[.99]">
                {idCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {idCopied ? 'ID СКОПІЙОВАНО' : 'СКОПІЮВАТИ ID'}
              </button>
              <p className="dp-explanatory-copy" className="mt-2 text-[10px] leading-relaxed text-emerald-100/65">Цей ID належить лише твоєму акаунту. Збережи його — він допоможе знайти саме твій профіль.</p>
            </div>
            <div className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3">
              <div className="mb-2 text-[10px] font-black tracking-wider text-white/55">СПОСОБИ ВХОДУ ТА ЗАХИСТ ПРОГРЕСУ</div>
              <div className="flex flex-wrap gap-2 text-[10px]">
                {passwordLinked && <span className="rounded-full border border-emerald-400/25 bg-emerald-950/40 px-2 py-1 text-emerald-200">Пошта і пароль підключені</span>}
                {googleLinked && <span className="rounded-full border border-emerald-400/25 bg-emerald-950/40 px-2 py-1 text-emerald-200">Google підключений</span>}
                {facebookLinked && <span className="rounded-full border border-emerald-400/25 bg-emerald-950/40 px-2 py-1 text-emerald-200">Facebook підключений</span>}
                {user.isAnonymous && <span className="rounded-full border border-amber-300/25 bg-amber-950/30 px-2 py-1 text-amber-100">Гостьовий акаунт — прив’яжи спосіб входу</span>}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {!googleLinked && <button type="button" onClick={linkGoogle} disabled={linkingGoogle} className="rounded-lg border border-white/20 bg-white px-3 py-2 text-xs font-bold text-[#202124] disabled:opacity-50">{linkingGoogle ? 'Підключення…' : 'Підключити Google'}</button>}
              </div>
              <button type="button" onClick={changeAccount} disabled={signingOut}
                className="mt-3 w-full rounded-xl border border-amber-300/40 bg-amber-950/30 px-3 py-3 text-xs font-black text-amber-100 disabled:opacity-50">
                {signingOut ? 'ЗБЕРЕЖЕННЯ ТА ВИХІД…' : 'ЗМІНИТИ АКАУНТ / ВИЙТИ'}
              </button>
              {accountMessage && <p className="dp-explanatory-copy" role="status" className="mt-2 text-[11px] leading-relaxed text-emerald-200">{accountMessage}</p>}
              {!googleLinked && !facebookLinked && user.isAnonymous && <p className="dp-explanatory-copy" className="mt-2 text-[10px] leading-relaxed text-amber-100/70">Поки акаунт гостьовий, прогрес може загубитися після очищення даних браузера або зміни пристрою.</p>}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-emerald-200/80">
              <span className="rounded-full bg-emerald-400/10 px-2 py-1">Рівень {gameState.level}</span>
              <span className="text-white/45">Гравець «Дикого Полісся»</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/50">
              <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: xpPercent + '%' }} />
            </div>
            <div className="mt-1 text-[10px] text-white/50">{xpIntoLevel} / 250 XP до наступного рівня</div>
          </div>
        </div>

        <nav className="grid grid-cols-4 gap-1 border-b border-white/10 bg-black/20 p-2">
          {([
            ['progress', Trophy, 'Прогрес'],
            ['messages', MessageCircle, 'Повідомлення'],
            ['tasks', ScrollText, 'Завдання'],
            ['journal', BookMarked, 'Журнал'],
          ] as const).map(([key, Icon, label]) => (
            <button key={key} type="button" onClick={() => setTab(key)} className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-2 text-xs font-bold transition-colors ${tab === key ? 'bg-emerald-700 text-white' : 'text-white/55 hover:bg-white/5'}`}>
              <Icon className="h-4 w-4" />{label}
            </button>
          ))}
        </nav>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === 'progress' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  [Fish, 'Виловлено', gameState.totalCaughtCount ?? 0],
                  [Award, 'XP загалом', gameState.xp ?? 0],
                  [Trophy, 'Рекорди', recordsCount],
                  [CheckCircle2, 'Завдання', completedCount],
                ].map(([Icon, label, value], index) => {
                  const StatIcon = Icon as typeof Fish;
                  return <div key={index} className="rounded-xl border border-white/10 bg-white/[.04] p-3">
                    <StatIcon className="mb-2 h-4 w-4 text-emerald-300" />
                    <div className="text-xl font-black tabular-nums">{value as number}</div>
                    <div className="text-[11px] text-white/50">{label as string}</div>
                  </div>;
                })}
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[.04] p-4">
                <div className="mb-3 flex items-center justify-between text-sm"><span className="font-bold">Дослідження Полісся</span><span className="text-emerald-300">{discoveredCount} видів</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-black/50"><div className="h-full bg-emerald-400" style={{ width: Math.min(100, discoveredCount / FISH_SPECIES.length * 100) + '%' }} /></div>
                <p className="dp-explanatory-copy" className="mt-2 text-[11px] text-white/45">Відкриті види фауни та аномальних мутантів</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[.04] p-4">
                <div className="text-xs font-bold text-white/70">Ігровий результат</div>
                <div className="mt-2 flex justify-between text-sm"><span className="text-white/55">Зароблено гривень</span><b className="text-amber-200">₴ {gameState.totalEarnedCredits ?? 0}</b></div>
                <div className="mt-2 flex justify-between text-sm"><span className="text-white/55">Відвідано локацій</span><b>{gameState.visitedLocationIds?.length ?? 0}</b></div>
              </div>
            </div>
          )}

          {tab === 'messages' && <CityChat embedded />}

          {tab === 'journal' && <JournalModal gameState={gameState} embedded onClose={() => setTab('progress')} />}

          {tab === 'tasks' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between"><h3 className="font-bold">Журнал завдань</h3><span className="text-xs text-emerald-300">{completedCount} виконано</span></div>
              {activeQuests.map((quest) => {
                const progress = gameState.questProgress?.[quest.id] ?? 0;
                const percent = Math.min(100, Math.round(progress / quest.targetCount * 100));
                return <article key={quest.id} className="rounded-xl border border-white/10 bg-white/[.04] p-3">
                  <div className="flex items-start justify-between gap-3"><div className="font-bold text-sm">{quest.title}</div><ChevronRight className="h-4 w-4 shrink-0 text-white/30" /></div>
                  <p className="dp-explanatory-copy mt-1 text-xs leading-relaxed text-white/55">{quest.description}</p>
                  <div className="mt-3 flex items-center justify-between text-[10px] text-white/50"><span>Прогрес</span><span>{progress} / {quest.targetCount}</span></div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/50"><div className="h-full bg-emerald-400" style={{ width: percent + '%' }} /></div>
                </article>;
              })}
              {completedCount > 0 && <div className="rounded-xl border border-emerald-400/20 bg-emerald-950/20 p-3 text-xs text-emerald-200">Виконано завдань: {completedCount}. Нагороди та здача завдань доступні у відповідних персонажів у бункері.</div>}
            </div>
          )}
        </div>
      </section>
      {showAdminPanel && <AdminCreditsPanel adminUid={user.uid} onClose={() => setShowAdminPanel(false)} />}
    </div>
  );
};
