import { getTmdbApiKey } from './api-key';
import { findDetails, mapDetails, mapSummary, pageFromTmdb, queryCatalog } from './catalog';
import { MOCK_CATALOG } from './mock-catalog';
import type {
  BrowseQuery,
  MediaDetails,
  MediaFilter,
  MediaSummary,
  MediaType,
  PageResult,
  TmdbDetailsItem,
  TmdbPage,
} from './models';

const BASE = 'https://api.themoviedb.org/3';

async function tmdb<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const url = new URL(`${BASE}${path}`);
  url.searchParams.set('api_key', getTmdbApiKey());
  url.searchParams.set('language', 'pt-BR');
  url.searchParams.set('include_adult', 'false');
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, String(value));
  const response = await fetch(url);
  if (!response.ok) throw new Error(`TMDB ${response.status}`);
  return (await response.json()) as T;
}

async function search(
  query: string,
  mediaType: MediaFilter,
  genreId: number | null,
  page: number,
): Promise<PageResult<MediaSummary>> {
  if (mediaType === 'movie' || mediaType === 'tv') {
    const data = await tmdb<TmdbPage>(`/search/${mediaType}`, { query, page });
    let results = (data.results ?? []).map((item) => mapSummary(item, mediaType));
    if (genreId) results = results.filter((item) => item.genreIds.includes(genreId));
    return pageFromTmdb(data.page, data.total_pages, genreId ? results.length : data.total_results, results);
  }
  const data = await tmdb<TmdbPage>('/search/multi', { query, page });
  let results = (data.results ?? [])
    .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
    .map((item) => mapSummary(item, item.media_type === 'tv' ? 'tv' : 'movie'));
  if (genreId) results = results.filter((item) => item.genreIds.includes(genreId));
  return pageFromTmdb(data.page, data.total_pages, genreId ? results.length : data.total_results, results);
}

async function discover(mediaType: MediaFilter, genreId: number, page: number): Promise<PageResult<MediaSummary>> {
  const params = { with_genres: genreId, page, sort_by: 'popularity.desc' };
  if (mediaType === 'movie' || mediaType === 'tv') {
    const data = await tmdb<TmdbPage>(`/discover/${mediaType}`, params);
    return pageFromTmdb(
      data.page,
      data.total_pages,
      data.total_results,
      (data.results ?? []).map((item) => mapSummary(item, mediaType)),
    );
  }
  const [movies, series] = await Promise.all([
    tmdb<TmdbPage>('/discover/movie', params),
    tmdb<TmdbPage>('/discover/tv', params),
  ]);
  const results = [
    ...(movies.results ?? []).map((item) => mapSummary(item, 'movie')),
    ...(series.results ?? []).map((item) => mapSummary(item, 'tv')),
  ].sort((a, b) => b.voteAverage - a.voteAverage);
  return pageFromTmdb(
    page,
    Math.max(movies.total_pages ?? 1, series.total_pages ?? 1),
    (movies.total_results ?? 0) + (series.total_results ?? 0),
    results,
  );
}

async function trending(mediaType: MediaFilter, page: number): Promise<PageResult<MediaSummary>> {
  if (mediaType === 'movie' || mediaType === 'tv') {
    const path = mediaType === 'movie' ? '/movie/popular' : '/tv/popular';
    const data = await tmdb<TmdbPage>(path, { page });
    return pageFromTmdb(
      data.page,
      data.total_pages,
      data.total_results,
      (data.results ?? []).map((item) => mapSummary(item, mediaType)),
    );
  }
  const data = await tmdb<TmdbPage>('/trending/all/week', { page });
  const results = (data.results ?? [])
    .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
    .map((item) => mapSummary(item, item.media_type === 'tv' ? 'tv' : 'movie'));
  return pageFromTmdb(data.page, data.total_pages, data.total_results, results);
}

export async function getPage(options: BrowseQuery): Promise<PageResult<MediaSummary>> {
  if (!getTmdbApiKey()) return queryCatalog(MOCK_CATALOG, options);
  const query = options.query.trim();
  if (query) return search(query, options.mediaType, options.genreId, options.page);
  if (options.genreId) return discover(options.mediaType, options.genreId, options.page);
  return trending(options.mediaType, options.page);
}

export async function getDetails(mediaType: MediaType, id: number): Promise<MediaDetails> {
  if (!getTmdbApiKey()) {
    const found = findDetails(MOCK_CATALOG, mediaType, id);
    if (!found) throw new Error('missing');
    return found;
  }
  const path = mediaType === 'movie' ? `/movie/${id}` : `/tv/${id}`;
  const raw = await tmdb<TmdbDetailsItem>(path, { append_to_response: 'credits,videos' });
  return mapDetails(raw, mediaType);
}
