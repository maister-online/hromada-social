import React, { useState } from 'react';
import { useCommonsPhoto } from './useCommonsPhoto';

interface CatalogPhotoProps {
  query: string;
  fallbackQueries?: string[];
  alt: string;
  className?: string;
  src?: string;
  strict?: boolean;
  emptyLabel?: string;
}

export const CatalogPhoto: React.FC<CatalogPhotoProps> = ({
  query,
  fallbackQueries = [],
  alt,
  className = 'w-full h-24',
  src: fixedSrc,
  strict = false,
  emptyLabel = 'Фото не знайдено',
}) => {
  const { ref, src: commonsSrc, failed, retry } = useCommonsPhoto(query, fallbackQueries, strict);
  const [fixedFailed, setFixedFailed] = useState(false);
  const imageSrc = fixedSrc && !fixedFailed ? fixedSrc : commonsSrc;
  const handleImageError = () => {
    if (fixedSrc && !fixedFailed) setFixedFailed(true);
    else retry();
  };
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
          onError={handleImageError}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center p-3 text-center text-[11px] text-slate-400">
          {failed ? emptyLabel : 'Шукаємо точне фото…'}
        </div>
      )}
    </div>
  );
};
