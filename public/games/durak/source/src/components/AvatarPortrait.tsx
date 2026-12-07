import { useState } from 'react';
import { getCharacterById } from '../data/characters';

interface AvatarPortraitProps {
  avatarId: string;
  name: string;
  sizeClass?: string;
  ringClass?: string;
}

const AVATAR_PALETTES: Record<string, { bg: string; hair: string; coat: string; skin: string }> = {
  maksym: { bg: '#173d34', hair: '#30251f', coat: '#b18a42', skin: '#d9a77f' },
  olena: { bg: '#3c2635', hair: '#241923', coat: '#9b405c', skin: '#efc1a1' },
  taras: { bg: '#34402b', hair: '#5a3824', coat: '#a76b32', skin: '#d59a70' },
  solomiya: { bg: '#28384a', hair: '#4a2d35', coat: '#647fa2', skin: '#f0c9b0' },
  bogdan: { bg: '#293b45', hair: '#51443a', coat: '#557c88', skin: '#d3a17d' },
  kateryna: { bg: '#3b2d4b', hair: '#30202c', coat: '#8060a0', skin: '#efc2a5' },
};

function IllustratedPortrait({ id }: { id: string }) {
  const p = AVATAR_PALETTES[id] ?? AVATAR_PALETTES.maksym;
  const longHair = id === 'olena' || id === 'solomiya' || id === 'kateryna';
  const beard = id === 'taras' || id === 'bogdan';
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label="Портрет гравця" className="h-full w-full">
      <defs>
        <linearGradient id="avatar-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={p.bg} />
          <stop offset="1" stopColor="#101714" />
        </linearGradient>
        <linearGradient id="avatar-coat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.coat} />
          <stop offset="1" stopColor="#171d19" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill="url(#avatar-bg)" />
      <circle cx="50" cy="42" r="36" fill="#ffffff" opacity=".045" />
      <path d="M8 100 Q12 72 34 68 L50 76 L66 68 Q89 73 93 100Z" fill="url(#avatar-coat)" />
      <path d="M42 62 L58 62 L61 77 L50 86 L39 77Z" fill={p.skin} />
      {longHair && <path d="M23 47 Q17 7 50 8 Q84 8 78 51 L74 77 Q64 83 64 57 L36 57 Q36 78 26 75Z" fill={p.hair} />}
      <ellipse cx="50" cy="41" rx="22" ry="27" fill={p.skin} />
      <path d="M28 36 Q26 10 50 12 Q75 11 73 37 Q62 27 49 27 Q37 28 28 36Z" fill={p.hair} />
      <path d="M31 40 Q35 36 41 39 M59 39 Q65 36 69 40" fill="none" stroke="#49342c" strokeWidth="2.2" strokeLinecap="round" />
      <ellipse cx="40" cy="44" rx="2" ry="1.7" fill="#29211f" />
      <ellipse cx="60" cy="44" rx="2" ry="1.7" fill="#29211f" />
      <path d="M49 46 L46 54 L51 55" fill="none" stroke="#b77e64" strokeWidth="1.5" strokeLinecap="round" />
      {beard ? <path d="M31 53 Q35 72 50 73 Q66 71 69 52 Q64 62 50 62 Q37 62 31 53Z" fill={p.hair} /> : <path d="M42 62 Q50 67 58 62" fill="none" stroke="#995d52" strokeWidth="1.8" strokeLinecap="round" />}
      <path d="M22 100 Q28 79 43 77 L50 84 L57 77 Q73 80 79 100" fill="none" stroke="#f4d18a" strokeOpacity=".5" strokeWidth="1.5" />
    </svg>
  );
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
        <IllustratedPortrait id={isPhotoUrl ? 'maksym' : avatarId} />
      )}
    </div>
  );
}
