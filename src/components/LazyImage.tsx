import React, { useEffect, useRef, useState } from 'react';
import { Skeleton } from './ui';

interface LazyImageProps extends Omit<
  React.ImgHTMLAttributes<HTMLImageElement>,
  'src' | 'alt' | 'onLoad'
> {
  src: string;
  alt: string;
  /** Klasser for den ytre boksen (sett fast høyde/aspekt her så siden ikke hopper). */
  wrapperClassName?: string;
}

/** Bilde med fast boks og Skeleton-plassholder til bildet er lastet (ingen layout-skift). */
export const LazyImage: React.FC<LazyImageProps> = ({
  src,
  alt,
  wrapperClassName = '',
  className = '',
  ...rest
}) => {
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setLoaded(Boolean(ref.current?.complete && ref.current.naturalWidth > 0));
  }, [src]);

  return (
    <div className={`relative overflow-hidden bg-[#111420] ${wrapperClassName}`}>
      {!loaded && <Skeleton className="absolute inset-0 rounded-none" />}
      <img
        ref={ref}
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={`${className} transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        {...rest}
      />
    </div>
  );
};
