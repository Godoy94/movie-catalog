import { describe, expect, it, vi } from 'vitest';
import { debounce, mapDetails, mapSummary, parseGenreId, pickTrailerUrl, queryCatalog } from './catalog';
import { parseFavorites, toggleFavoriteList } from './favorites-core';
import { formatRating, titleCount } from './format';
import { genreName } from './genres';
import { MOCK_CATALOG } from './mock-catalog';
import type { MediaSummary } from './models';

const browse = { query: '', mediaType: 'all' as const, genreId: null, page: 1 };

describe('catálogo local', () => {
  it('pagina de 12 em 12 e preserva o total', () => {
    const page = queryCatalog(MOCK_CATALOG, browse);
    expect(page.results).toHaveLength(12);
    expect(page.totalResults).toBe(MOCK_CATALOG.length);
    expect(page.totalPages).toBe(Math.ceil(MOCK_CATALOG.length / 12));
    expect(page.results[0]?.title).toBe('Cidade de Deus');
  });

  it('busca sem acento e sem diferenciar maiúsculas', () => {
    const cidade = queryCatalog(MOCK_CATALOG, { ...browse, query: 'cidade' });
    expect(cidade.results.map((item) => item.title)).toContain('Cidade de Deus');

    const xogun = queryCatalog(MOCK_CATALOG, { ...browse, query: 'XOGUN' });
    expect(xogun.results.map((item) => item.title)).toContain('Xógun');
  });

  it('cruza tipo e gênero', () => {
    const page = queryCatalog(MOCK_CATALOG, { ...browse, mediaType: 'movie', genreId: 27 });
    expect(page.totalResults).toBeGreaterThan(0);
    expect(page.results.every((item) => item.mediaType === 'movie' && item.genreIds.includes(27))).toBe(true);
  });

  it('devolve vazio depois da última página', () => {
    const page = queryCatalog(MOCK_CATALOG, { ...browse, page: 99 });
    expect(page.results).toEqual([]);
    expect(page.totalResults).toBe(MOCK_CATALOG.length);
  });

  it('nomeia todos os gêneros usados no mock', () => {
    for (const item of MOCK_CATALOG) {
      for (const id of item.genreIds) expect(genreName(id)).not.toBe('Outros');
    }
  });
});

describe('mapeamento da TMDB', () => {
  it('prefere o trailer em português', () => {
    const url = pickTrailerUrl({
      results: [
        { site: 'YouTube', type: 'Trailer', key: 'en-key', iso_639_1: 'en' },
        { site: 'YouTube', type: 'Trailer', key: 'pt-key', iso_639_1: 'pt' },
        { site: 'Vimeo', type: 'Trailer', key: 'ignore', iso_639_1: 'pt' },
      ],
    });
    expect(url).toBe('https://www.youtube.com/watch?v=pt-key');
  });

  it('usa o nome da série e a data de estreia', () => {
    const summary = mapSummary(
      { id: 9, name: 'Dark', first_air_date: '2017-12-01', vote_average: 8.7, genre_ids: [18] },
      'tv',
    );
    expect(summary).toMatchObject({ title: 'Dark', releaseDate: '2017-12-01', mediaType: 'tv' });
  });

  it('monta elenco, temporadas e trailer nos detalhes', () => {
    const details = mapDetails(
      {
        id: 4,
        name: 'Dark',
        overview: 'Tempo',
        number_of_seasons: 3,
        episode_run_time: [55],
        genres: [{ id: 18, name: 'Drama' }],
        credits: { cast: [{ id: 1, name: 'Louis Hofmann', character: 'Jonas' }] },
        videos: { results: [{ site: 'YouTube', type: 'Trailer', key: 'abc', iso_639_1: 'pt' }] },
      },
      'tv',
    );
    expect(details.seasons).toBe(3);
    expect(details.runtime).toBe(55);
    expect(details.cast[0]?.character).toBe('Jonas');
    expect(details.trailerUrl).toContain('abc');
    expect(details.genres[0]?.name).toBe('Drama');
  });
});

describe('favoritos e formatação', () => {
  const item: MediaSummary = {
    id: 1001,
    mediaType: 'movie',
    title: 'Cidade de Deus',
    overview: '',
    releaseDate: '2002-01-01',
    voteAverage: 8.6,
    genreIds: [18],
    posterPath: null,
    backdropPath: null,
  };

  it('adiciona e remove sem duplicar', () => {
    const added = toggleFavoriteList([], item);
    expect(added).toHaveLength(1);
    expect(toggleFavoriteList(added, item)).toEqual([]);
    expect(toggleFavoriteList(added, item).length).toBe(0);
  });

  it('ignora json inválido e recupera um item salvo', () => {
    expect(parseFavorites('não é json')).toEqual([]);
    expect(parseFavorites(JSON.stringify([item, { id: 'x' }]))).toEqual([item]);
  });

  it('formata nota e contagem em português', () => {
    expect(formatRating(8.6)).toBe('8,6');
    expect(formatRating(0)).toBe('s/n');
    expect(titleCount(1)).toBe('1 título');
    expect(titleCount(2)).toBe('2 títulos');
    expect(parseGenreId('18')).toBe(18);
    expect(parseGenreId('0')).toBeNull();
  });
});

describe('debounce', () => {
  it('dispara só o último valor depois do intervalo', () => {
    vi.useFakeTimers();
    const calls: string[] = [];
    const delayed = debounce((value) => calls.push(value), 400);
    delayed.call('a');
    delayed.call('ab');
    vi.advanceTimersByTime(399);
    expect(calls).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(calls).toEqual(['ab']);
    delayed.flush('agora');
    expect(calls).toEqual(['ab', 'agora']);
    vi.useRealTimers();
  });
});
