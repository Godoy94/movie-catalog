import type { MediaSummary, MediaType } from './models';

export const FAVORITES_KEY = 'cartaz.favorites';

export function sameTitle(a: Pick<MediaSummary, 'id' | 'mediaType'>, b: Pick<MediaSummary, 'id' | 'mediaType'>): boolean {
  return a.id === b.id && a.mediaType === b.mediaType;
}

export function hasFavorite(items: readonly MediaSummary[], id: number, mediaType: MediaType): boolean {
  return items.some((item) => item.id === id && item.mediaType === mediaType);
}

export function toggleFavoriteList(items: readonly MediaSummary[], item: MediaSummary): MediaSummary[] {
  if (hasFavorite(items, item.id, item.mediaType)) {
    return items.filter((entry) => !sameTitle(entry, item));
  }
  return [item, ...items];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function parseFavorites(raw: string | null): MediaSummary[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const items: MediaSummary[] = [];
    for (const entry of parsed) {
      if (!isRecord(entry)) continue;
      if (typeof entry['id'] !== 'number') continue;
      if (entry['mediaType'] !== 'movie' && entry['mediaType'] !== 'tv') continue;
      if (typeof entry['title'] !== 'string') continue;
      const genreIds = Array.isArray(entry['genreIds'])
        ? entry['genreIds'].filter((id): id is number => typeof id === 'number')
        : [];
      items.push({
        id: entry['id'],
        mediaType: entry['mediaType'],
        title: entry['title'],
        overview: typeof entry['overview'] === 'string' ? entry['overview'] : '',
        releaseDate: typeof entry['releaseDate'] === 'string' ? entry['releaseDate'] : '',
        voteAverage: typeof entry['voteAverage'] === 'number' ? entry['voteAverage'] : 0,
        genreIds,
        posterPath: typeof entry['posterPath'] === 'string' ? entry['posterPath'] : null,
        backdropPath: typeof entry['backdropPath'] === 'string' ? entry['backdropPath'] : null,
      });
    }
    return items;
  } catch {
    return [];
  }
}

export function readFavorites(storage: Pick<Storage, 'getItem'> = localStorage): MediaSummary[] {
  return parseFavorites(storage.getItem(FAVORITES_KEY));
}

export function writeFavorites(items: readonly MediaSummary[], storage: Pick<Storage, 'setItem'> = localStorage): void {
  storage.setItem(FAVORITES_KEY, JSON.stringify(items));
}
