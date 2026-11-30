import { genreName } from './genres';
import type {
  BrowseQuery,
  MediaDetails,
  MediaFilter,
  MediaSummary,
  MediaType,
  PageResult,
  TmdbDetailsItem,
  TmdbListItem,
  TmdbVideo,
} from './models';

export const PAGE_SIZE = 12;
export const SEARCH_DEBOUNCE_MS = 400;

export function parseMediaFilter(value: string | null | undefined): MediaFilter {
  return value === 'movie' || value === 'tv' ? value : 'all';
}

export function parseGenreId(value: string | null | undefined): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export function normalize(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

export function debounce(fn: (value: string) => void, ms = SEARCH_DEBOUNCE_MS): {
  call: (value: string) => void;
  cancel: () => void;
  flush: (value: string) => void;
} {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const run = (value: string): void => {
    if (timer) clearTimeout(timer);
    timer = null;
    fn(value);
  };
  return {
    call(value: string) {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => run(value), ms);
    },
    cancel() {
      if (timer) clearTimeout(timer);
      timer = null;
    },
    flush(value: string) {
      run(value);
    },
  };
}

function matches(item: MediaDetails, options: BrowseQuery): boolean {
  if (options.mediaType !== 'all' && item.mediaType !== options.mediaType) return false;
  if (options.genreId != null && !item.genreIds.includes(options.genreId)) return false;
  const query = normalize(options.query);
  if (!query) return true;
  return normalize(item.title).includes(query) || normalize(item.overview).includes(query);
}

export function toSummary(item: MediaDetails): MediaSummary {
  return {
    id: item.id,
    mediaType: item.mediaType,
    title: item.title,
    overview: item.overview,
    releaseDate: item.releaseDate,
    voteAverage: item.voteAverage,
    genreIds: item.genreIds,
    posterPath: item.posterPath,
    backdropPath: item.backdropPath,
  };
}

export function queryCatalog(source: readonly MediaDetails[], options: BrowseQuery): PageResult<MediaSummary> {
  const filtered = source.filter((item) => matches(item, options));
  const totalResults = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalResults / PAGE_SIZE));
  const page = Math.max(1, options.page || 1);
  if (totalResults === 0 || page > totalPages) {
    return { page: totalResults === 0 ? 1 : page, totalPages, totalResults, results: [] };
  }
  const start = (page - 1) * PAGE_SIZE;
  return {
    page,
    totalPages,
    totalResults,
    results: filtered.slice(start, start + PAGE_SIZE).map(toSummary),
  };
}

export function findDetails(source: readonly MediaDetails[], mediaType: MediaType, id: number): MediaDetails | null {
  return source.find((item) => item.id === id && item.mediaType === mediaType) ?? null;
}

export function pickTrailerUrl(videos: { results?: TmdbVideo[] } | null | undefined): string | null {
  const trailers = (videos?.results ?? []).filter(
    (video) => video.site === 'YouTube' && Boolean(video.key) && (video.type === 'Trailer' || video.type === 'Teaser'),
  );
  const preferred =
    trailers.find((video) => video.iso_639_1 === 'pt' && video.type === 'Trailer') ??
    trailers.find((video) => video.type === 'Trailer') ??
    trailers[0];
  return preferred?.key ? `https://www.youtube.com/watch?v=${preferred.key}` : null;
}

export function mapSummary(raw: TmdbListItem, mediaType: MediaType): MediaSummary {
  const title = mediaType === 'tv' ? raw.name || raw.title || 'Sem título' : raw.title || raw.name || 'Sem título';
  return {
    id: raw.id,
    mediaType,
    title,
    overview: raw.overview ?? '',
    releaseDate: (mediaType === 'tv' ? raw.first_air_date : raw.release_date) ?? '',
    voteAverage: raw.vote_average ?? 0,
    genreIds: raw.genre_ids ?? [],
    posterPath: raw.poster_path ?? null,
    backdropPath: raw.backdrop_path ?? null,
  };
}

export function mapDetails(raw: TmdbDetailsItem, mediaType: MediaType): MediaDetails {
  const summary = mapSummary(raw, mediaType);
  const genres = raw.genres?.length
    ? raw.genres.map((genre) => ({ id: genre.id, name: genre.name }))
    : summary.genreIds.map((id) => ({ id, name: genreName(id) }));
  return {
    ...summary,
    genreIds: genres.map((genre) => genre.id),
    runtime: mediaType === 'movie' ? (raw.runtime ?? null) : (raw.episode_run_time?.[0] ?? null),
    seasons: mediaType === 'tv' ? (raw.number_of_seasons ?? null) : null,
    genres,
    cast: (raw.credits?.cast ?? []).slice(0, 12).map((member) => ({
      id: member.id,
      name: member.name,
      character: member.character ?? '',
      profilePath: member.profile_path ?? null,
    })),
    trailerUrl: pickTrailerUrl(raw.videos),
    tagline: raw.tagline ?? '',
  };
}

export function pageFromTmdb<T>(
  page: number | undefined,
  totalPages: number | undefined,
  totalResults: number | undefined,
  results: T[],
): PageResult<T> {
  const safePage = page && page > 0 ? page : 1;
  const safeTotal = totalResults ?? results.length;
  const safePages = totalPages && totalPages > 0 ? totalPages : results.length > 0 ? safePage : 1;
  return { page: safePage, totalPages: safePages, totalResults: safeTotal, results };
}
