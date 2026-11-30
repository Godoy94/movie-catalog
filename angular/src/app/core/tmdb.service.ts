import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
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

@Injectable({ providedIn: 'root' })
export class TmdbService {
  private readonly http = inject(HttpClient);

  async getPage(options: BrowseQuery): Promise<PageResult<MediaSummary>> {
    if (!getTmdbApiKey()) return queryCatalog(MOCK_CATALOG, options);
    const query = options.query.trim();
    if (query) return this.search(query, options.mediaType, options.genreId, options.page);
    if (options.genreId) return this.discover(options.mediaType, options.genreId, options.page);
    return this.trending(options.mediaType, options.page);
  }

  async getDetails(mediaType: MediaType, id: number): Promise<MediaDetails> {
    if (!getTmdbApiKey()) {
      const found = findDetails(MOCK_CATALOG, mediaType, id);
      if (!found) throw new Error('missing');
      return found;
    }
    const path = mediaType === 'movie' ? `/movie/${id}` : `/tv/${id}`;
    const raw = await this.get<TmdbDetailsItem>(path, { append_to_response: 'credits,videos' });
    return mapDetails(raw, mediaType);
  }

  private async search(
    query: string,
    mediaType: MediaFilter,
    genreId: number | null,
    page: number,
  ): Promise<PageResult<MediaSummary>> {
    if (mediaType === 'movie' || mediaType === 'tv') {
      const data = await this.get<TmdbPage>(`/search/${mediaType}`, { query, page });
      let results = (data.results ?? []).map((item) => mapSummary(item, mediaType));
      if (genreId) results = results.filter((item) => item.genreIds.includes(genreId));
      return pageFromTmdb(data.page, data.total_pages, genreId ? results.length : data.total_results, results);
    }
    const data = await this.get<TmdbPage>('/search/multi', { query, page });
    let results = (data.results ?? [])
      .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
      .map((item) => mapSummary(item, item.media_type === 'tv' ? 'tv' : 'movie'));
    if (genreId) results = results.filter((item) => item.genreIds.includes(genreId));
    return pageFromTmdb(data.page, data.total_pages, genreId ? results.length : data.total_results, results);
  }

  private async discover(mediaType: MediaFilter, genreId: number, page: number): Promise<PageResult<MediaSummary>> {
    const params = { with_genres: genreId, page, sort_by: 'popularity.desc' };
    if (mediaType === 'movie') {
      const data = await this.get<TmdbPage>('/discover/movie', params);
      return pageFromTmdb(
        data.page,
        data.total_pages,
        data.total_results,
        (data.results ?? []).map((item) => mapSummary(item, 'movie')),
      );
    }
    if (mediaType === 'tv') {
      const data = await this.get<TmdbPage>('/discover/tv', params);
      return pageFromTmdb(
        data.page,
        data.total_pages,
        data.total_results,
        (data.results ?? []).map((item) => mapSummary(item, 'tv')),
      );
    }
    const [movies, series] = await Promise.all([
      this.get<TmdbPage>('/discover/movie', params),
      this.get<TmdbPage>('/discover/tv', params),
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

  private async trending(mediaType: MediaFilter, page: number): Promise<PageResult<MediaSummary>> {
    if (mediaType === 'movie') {
      const data = await this.get<TmdbPage>('/movie/popular', { page });
      return pageFromTmdb(
        data.page,
        data.total_pages,
        data.total_results,
        (data.results ?? []).map((item) => mapSummary(item, 'movie')),
      );
    }
    if (mediaType === 'tv') {
      const data = await this.get<TmdbPage>('/tv/popular', { page });
      return pageFromTmdb(
        data.page,
        data.total_pages,
        data.total_results,
        (data.results ?? []).map((item) => mapSummary(item, 'tv')),
      );
    }
    const data = await this.get<TmdbPage>('/trending/all/week', { page });
    const results = (data.results ?? [])
      .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
      .map((item) => mapSummary(item, item.media_type === 'tv' ? 'tv' : 'movie'));
    return pageFromTmdb(data.page, data.total_pages, data.total_results, results);
  }

  private get<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
    const query: Record<string, string> = {
      api_key: getTmdbApiKey(),
      language: 'pt-BR',
      include_adult: 'false',
    };
    for (const [name, value] of Object.entries(params)) query[name] = String(value);
    return firstValueFrom(this.http.get<T>(`https://api.themoviedb.org/3${path}`, { params: query }));
  }
}
