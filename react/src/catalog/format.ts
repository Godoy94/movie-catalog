import type { MediaDetails, MediaType } from './models';

export const TONE_GRADIENTS = [
  'linear-gradient(160deg, #3a1d12 0%, #c46a3a 46%, #140e0c 100%)',
  'linear-gradient(165deg, #12182a 0%, #3d5a80 48%, #0c1018 100%)',
  'linear-gradient(160deg, #241232 0%, #6d3ea3 44%, #120c18 100%)',
  'linear-gradient(155deg, #10241c 0%, #1f8a70 50%, #0b1412 100%)',
  'linear-gradient(160deg, #2a1218 0%, #a33b4a 46%, #14090c 100%)',
  'linear-gradient(165deg, #241c0e 0%, #c6a15a 42%, #141008 100%)',
  'linear-gradient(160deg, #0e1c28 0%, #2a6f97 52%, #0a1218 100%)',
  'linear-gradient(155deg, #1c1c1c 0%, #5e5a55 42%, #0e0e0e 100%)',
] as const;

export function toneBackground(id: number): string {
  const index = Math.abs(id) % TONE_GRADIENTS.length;
  return TONE_GRADIENTS[index] ?? TONE_GRADIENTS[0];
}

export function formatRating(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return 's/n';
  return value.toFixed(1).replace('.', ',');
}

export function formatYear(date: string): string {
  const year = date.slice(0, 4);
  return /^\d{4}$/.test(year) ? year : '—';
}

export function mediaLabel(type: MediaType): string {
  return type === 'movie' ? 'Filme' : 'Série';
}

export function titleCount(total: number): string {
  return total === 1 ? '1 título' : `${total} títulos`;
}

export function formatRuntime(
  details: Pick<MediaDetails, 'mediaType' | 'runtime' | 'seasons'>,
): string | null {
  const parts: string[] = [];
  if (details.mediaType === 'tv' && details.seasons) {
    parts.push(details.seasons === 1 ? '1 temporada' : `${details.seasons} temporadas`);
  }
  if (details.runtime) parts.push(`${details.runtime} min`);
  return parts.length > 0 ? parts.join(' · ') : null;
}

export function imageUrl(
  path: string | null | undefined,
  size: 'w185' | 'w342' | 'w500' | 'w780' | 'w1280' = 'w342',
): string | null {
  if (!path) return null;
  if (path.startsWith('https://') || path.startsWith('http://')) return path;
  return `https://image.tmdb.org/t/p/${size}${path}`;
}

export function initialOf(title: string): string {
  const letter = title.trim().charAt(0);
  return letter ? letter.toLocaleUpperCase('pt-BR') : 'C';
}
