import React from 'react';
import { useCommonsPhoto } from './useCommonsPhoto';

interface CatalogPhotoProps {
  query: string;
  fallbackQueries?: string[];
  alt: string;
  className?: string;
  src?: string;
}

export const CatalogPhoto: React.FC<CatalogPhotoProps> = ({
  query,
  fallbackQueries = ['historical artifact museum collection', 'metal detecting finds museum'],
  alt,
  className = 'w-full h-24',
  src: fixedSrc,
}) => {
  const { ref, src: commonsSrc, failed, retry } = useCommonsPhoto(query, fallbackQueries);
  const imageSrc = fixedSrc || commonsSrc;
  return (
    <div
      ref={ref}
      role="img"
      aria-label={alt}
      className={`catalog-photo-frame relative overflow-hidden bg-gradient-to-br from-slate-800 to-slate-950 ${className}`}
    >
      {imageSrc ? (
        <img
          src={imageSrc}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={fixedSrc ? undefined : retry}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center p-3 text-center text-[11px] text-slate-400">
          {failed ? 'Фото не знайдено' : 'Шукаємо фото знахідки…'}
        </div>
      )}
    </div>
  );
};
