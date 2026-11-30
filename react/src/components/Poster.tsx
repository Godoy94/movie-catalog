import { useEffect, useState } from 'react';
import { imageUrl, initialOf, toneBackground } from '../catalog/format';

interface PosterProps {
  title: string;
  posterPath: string | null;
  toneId: number;
  alt?: string;
  size?: 'w342' | 'w500' | 'w780' | 'w1280';
  mark?: boolean;
}

export function Poster({ title, posterPath, toneId, alt = '', size = 'w500', mark = true }: PosterProps) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [posterPath]);
  const src = failed ? null : imageUrl(posterPath, size);

  return (
    <div className="absolute inset-0" style={{ background: toneBackground(toneId) }}>
      {src ? (
        <img src={src} alt={alt} className="h-full w-full object-cover" onError={() => setFailed(true)} />
      ) : mark ? (
        <div className="flex h-full items-center justify-center">
          <span className="font-display text-6xl text-white/30">{initialOf(title)}</span>
        </div>
      ) : null}
    </div>
  );
}
