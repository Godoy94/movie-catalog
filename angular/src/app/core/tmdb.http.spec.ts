import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../environments/environment';
import { TmdbService } from './tmdb.service';

describe('TmdbService com a rede simulada', () => {
  let http: HttpTestingController;
  let service: TmdbService;

  beforeEach(() => {
    environment.tmdbApiKey = 'chave-falsa';
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting(), TmdbService],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(TmdbService);
  });

  afterEach(() => {
    environment.tmdbApiKey = '';
    http.verify();
  });

  it('não chama a TMDB sem chave', async () => {
    environment.tmdbApiKey = '';
    const page = await service.getPage({ query: 'parasita', mediaType: 'all', genreId: null, page: 1 });
    expect(page.results[0]?.title).toBe('Parasita');
    http.expectNone(() => true);
  });

  it('pede a semana em alta e descarta pessoa', async () => {
    const pending = service.getPage({ query: '', mediaType: 'all', genreId: null, page: 1 });
    const req = http.expectOne((request) => request.url === 'https://api.themoviedb.org/3/trending/all/week');
    expect(req.request.params.get('api_key')).toBe('chave-falsa');
    expect(req.request.params.get('language')).toBe('pt-BR');
    expect(req.request.params.get('include_adult')).toBe('false');
    req.flush({
      page: 1,
      total_pages: 2,
      total_results: 40,
      results: [
        { id: 9, media_type: 'person', name: 'Alguém' },
        { id: 2, media_type: 'movie', title: 'Duna', release_date: '2024-03-01', vote_average: 8.1, genre_ids: [878] },
      ],
    });
    const page = await pending;
    expect(page.results.map((entry) => entry.title)).toEqual(['Duna']);
    expect(page.totalResults).toBe(40);
  });

  it('busca série e filtra o gênero na página recebida', async () => {
    const pending = service.getPage({ query: ' dark ', mediaType: 'tv', genreId: 18, page: 1 });
    const req = http.expectOne((request) => request.url.includes('/search/tv'));
    expect(req.request.params.get('query')).toBe('dark');
    req.flush({
      page: 1,
      total_pages: 3,
      total_results: 30,
      results: [
        { id: 1, name: 'Dark', first_air_date: '2017-12-01', vote_average: 8.7, genre_ids: [18] },
        { id: 2, name: 'Outra', vote_average: 7, genre_ids: [35] },
      ],
    });
    const page = await pending;
    expect(page.results).toHaveLength(1);
    expect(page.results[0]).toMatchObject({ title: 'Dark', releaseDate: '2017-12-01' });
    expect(page.totalResults).toBe(1);
  });

  it('junta discover de filme e série e ordena pela nota', async () => {
    const pending = service.getPage({ query: ' ', mediaType: 'all', genreId: 18, page: 2 });
    const movies = http.expectOne((request) => request.url.includes('/discover/movie'));
    const series = http.expectOne((request) => request.url.includes('/discover/tv'));
    expect(movies.request.params.get('with_genres')).toBe('18');
    expect(movies.request.params.get('page')).toBe('2');
    expect(movies.request.params.get('sort_by')).toBe('popularity.desc');
    movies.flush({
      page: 2,
      total_pages: 4,
      total_results: 40,
      results: [{ id: 1, title: 'Filme', vote_average: 6, genre_ids: [18] }],
    });
    series.flush({
      page: 2,
      total_pages: 9,
      total_results: 80,
      results: [{ id: 2, name: 'Série', vote_average: 9, genre_ids: [18], first_air_date: '2019-01-01' }],
    });
    const page = await pending;
    expect(page.results.map((entry) => entry.title)).toEqual(['Série', 'Filme']);
    expect(page.page).toBe(2);
    expect(page.totalPages).toBe(9);
    expect(page.totalResults).toBe(120);
  });

  it('abre a ficha e limita o elenco', async () => {
    const pending = service.getDetails('movie', 550);
    const req = http.expectOne((request) => request.url === 'https://api.themoviedb.org/3/movie/550');
    expect(req.request.params.get('append_to_response')).toBe('credits,videos');
    req.flush({
      id: 550,
      title: 'Clube da Luta',
      overview: '',
      runtime: 139,
      genres: [],
      genre_ids: [18],
      credits: {
        cast: Array.from({ length: 13 }, (_, index) => ({ id: index + 1, name: `Pessoa ${index + 1}` })),
      },
      videos: { results: [{ site: 'YouTube', type: 'Teaser', key: 'teaser', iso_639_1: 'en' }] },
    });
    const details = await pending;
    expect(details.title).toBe('Clube da Luta');
    expect(details.cast).toHaveLength(12);
    expect(details.runtime).toBe(139);
    expect(details.seasons).toBeNull();
    expect(details.trailerUrl).toContain('teaser');
    expect(details.genres[0]?.name).toBe('Drama');
  });

  it('traduz erro http e usa os endpoints de popular', async () => {
    const failing = service.getPage({ query: '', mediaType: 'movie', genreId: null, page: 1 });
    const movie = http.expectOne((request) => request.url.includes('/movie/popular'));
    movie.flush('erro', { status: 502, statusText: 'Bad Gateway' });
    await expect(failing).rejects.toMatchObject({ status: 502 });

    const pending = service.getPage({ query: '', mediaType: 'tv', genreId: null, page: 1 });
    const tv = http.expectOne((request) => request.url.includes('/tv/popular'));
    tv.flush({ page: 1, total_pages: 1, total_results: 0, results: [] });
    const page = await pending;
    expect(page.results).toEqual([]);
  });
});
