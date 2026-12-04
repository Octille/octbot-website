'use client';

import { useCallback, useState } from 'react';

/**
 * An <img> that fades in once it has loaded, instead of popping in (it sits on its placeholder
 * until then). Already-cached images show at once. Without JavaScript they show normally (layout.tsx).
 */
export function FadeImg({ className, ...props }: React.ImgHTMLAttributes<HTMLImageElement>) {
  const [loaded, setLoaded] = useState(false);
  // A cached image can finish before React attaches onLoad: check when the element mounts
  const ref = useCallback((el: HTMLImageElement | null) => {
    if (el?.complete && el.naturalWidth) setLoaded(true);
  }, []);
  return (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img {...props} ref={ref} className={`fade-img${className ? ` ${className}` : ''}`} data-loaded={loaded || undefined} onLoad={() => setLoaded(true)} onError={() => setLoaded(true)} />
  );
}
