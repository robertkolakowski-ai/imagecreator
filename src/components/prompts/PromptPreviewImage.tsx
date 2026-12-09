import React, { useState } from 'react';
import { Skeleton } from '../ui';

interface Props {
  src: string;
  alt: string;
  /** Reserve-bilde ved lastefeil (kategori-illustrasjon). */
  fallbackSrc?: string | null;
  allowFallback: boolean;
}

/** Forhåndsvisning med fast 4:3-boks (ingen layout-hopp), skeleton mens bildet laster og lazy/async-lasting. */
export const PromptPreviewImage: React.FC<Props> = ({ src, alt, fallbackSrc, allowFallback }) => {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="relative w-full aspect-[4/3] bg-[#090B11] overflow-hidden">
      {!loaded && <Skeleton className="absolute inset-0 rounded-none" />}
      <img
        src={src}
        alt={alt}
        width={640}
        height={480}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={(e) => {
          if (allowFallback && fallbackSrc && !e.currentTarget.dataset.fallback) {
            e.currentTarget.dataset.fallback = 'true';
            e.currentTarget.src = fallbackSrc;
          } else {
            e.currentTarget.style.visibility = 'hidden';
            setLoaded(true);
          }
        }}
        className={`relative w-full h-full object-contain transition-opacity ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
};
