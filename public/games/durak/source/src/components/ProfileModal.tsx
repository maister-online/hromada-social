import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { CHARACTER_PROFILES } from '../data/characters';
import type { PlayerProfile } from '../hooks/useOnlineClient';
import { soundFx } from '../utils/sound';

interface ProfileModalProps {
  open: boolean;
  profile: PlayerProfile;
  onSave: (next: PlayerProfile) => void;
  onClose: () => void;
}

export function ProfileModal({ open, profile, onSave, onClose }: ProfileModalProps) {
  const [name, setName] = useState(profile.name);
  const [avatarId, setAvatarId] = useState(profile.avatarId);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    soundFx.playClick();
    const cleaned = name.trim().slice(0, 24) || 'Гравець';
    onSave({
      ...profile,
      name: cleaned,
      avatarId,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-amber-500/25 bg-[#101915] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 id="profile-modal-title" className="font-display text-2xl font-semibold text-amber-100">
            Профіль гравця
          </h2>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onClose();
            }}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Закрити"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 px-6 py-5">
          <div>
            <label htmlFor="player-nickname" className="mb-2 block text-sm font-medium text-stone-300">
              Ваш нікнейм за столом
            </label>
            <input
              id="player-nickname"
              type="text"
              maxLength={24}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Введіть імʼя або нікнейм"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-base text-white placeholder-stone-500 outline-none transition-colors focus:border-amber-400"
            />
          </div>

          <div>
            <span className="mb-2.5 block text-sm font-medium text-stone-300">
              Оберіть портрет аватара
            </span>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
              {CHARACTER_PROFILES.map((char) => {
                const selected = avatarId === char.id;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setAvatarId(char.id);
                    }}
                    className={`group relative overflow-hidden rounded-xl border p-1 transition-all ${
                      selected
                        ? 'border-amber-400 bg-amber-500/15 ring-2 ring-amber-400/50'
                        : 'border-white/10 bg-white/5 hover:border-white/30'
                    }`}
                  >
                    <div className="aspect-square w-full overflow-hidden rounded-lg">
                      <img
                        src={char.portraitUrl}
                        alt={char.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <span className="mt-1 block truncate text-center text-xs font-medium text-stone-200">
                      {char.name}
                    </span>
                    {selected && (
                      <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-stone-950 shadow">
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-white/10 px-6 py-4">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onClose();
            }}
            className="rounded-lg border border-white/15 px-4 py-2.5 text-sm font-medium text-stone-300 transition-colors hover:bg-white/5"
          >
            Скасувати
          </button>
          <button
            type="submit"
            className="rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-stone-950 transition-colors hover:bg-amber-400"
          >
            Зберегти профіль
          </button>
        </div>
      </form>
    </div>
  );
}
