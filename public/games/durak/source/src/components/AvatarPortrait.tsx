import { useState } from 'react';
import { getCharacterById } from '../data/characters';

interface AvatarPortraitProps {
  avatarId: string;
  name: string;
  sizeClass?: string;
  ringClass?: string;
}

export function AvatarPortrait({
  avatarId,
  name,
  sizeClass = 'h-12 w-12',
  ringClass = 'ring-1 ring-white/20',
}: AvatarPortraitProps) {
  const [imgError, setImgError] = useState(false);
  const isPhotoUrl = /^https?:\/\//i.test(avatarId);
  const character = getCharacterById(isPhotoUrl ? 'maksym' : avatarId);
  const portraitUrl = isPhotoUrl ? avatarId : character.portraitUrl;
  const initial = (name || character.name).trim().charAt(0).toUpperCase() || 'Г';

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-emerald-900 to-stone-900 ${sizeClass} ${ringClass}`}
    >
      {!imgError ? (
        <img
          src={portraitUrl}
          alt={name || character.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover object-top"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center font-display text-lg font-semibold text-amber-200">
          {initial}
        </div>
      )}
    </div>
  );
}
