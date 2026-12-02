import { describe, expect, it, vi } from 'vitest';
import {
  debounce,
  findDetails,
  mapDetails,
  mapSummary,
  pageFromTmdb,
  parseGenreId,
  parseMediaFilter,
  pickTrailerUrl,
  queryCatalog,
} from './catalog';
import { parseFavorites, readFavorites, toggleFavoriteList, writeFavorites } from './favorites-core';
import {
  TONE_GRADIENTS,
  formatRating,
  formatRuntime,
  formatYear,
  imageUrl,
  initialOf,
  mediaLabel,
  titleCount,
  toneBackground,
} from './format';
import { genreName } from './genres';
import { MOCK_CATALOG } from './mock-catalog';
import type { MediaDetails, MediaSummary } from './models';

const browse = { query: '', mediaType: 'all' as const, genreId: null, page: 1 };

const item: MediaSummary = {
  id: 7,
  mediaType: 'movie',
  title: 'Matrix',
  overview: 'Neo',
  releaseDate: '1999-03-31',
  voteAverage: 8.7,
  genreIds: [878],
  posterPath: '/matrix.jpg',
  backdropPath: null,
};

describe('bordas do catálogo local', () => {
  it('trata fonte vazia, página inválida e busca só com espaço', () => {
    expect(queryCatalog([], { ...browse, query: 'nada', page: 4 })).toEqual({
      page: 1,
      totalPages: 1,
      totalResults: 0,
      results: [],
    });

    const first = queryCatalog(MOCK_CATALOG, { ...browse, page: 0 });
    expect(first.page).toBe(1);
    expect(first.results[0]?.title).toBe('Cidade de Deus');

    const spaced = queryCatalog(MOCK_CATALOG, { ...browse, query: '   ' });
    expect(spaced.totalResults).toBe(MOCK_CATALOG.length);
  });

  it('acha pelo texto da sinopse, sem acento', () => {
    const page = queryCatalog(MOCK_CATALOG, { ...browse, query: 'chico' });
    expect(page.results.map((entry) => entry.title)).toContain('O Auto da Compadecida');
  });

  it('devolve a página do meio e zera um gênero que não existe', () => {
    const middle = queryCatalog(MOCK_CATALOG, { ...browse, page: 2 });
    expect(middle.results).toHaveLength(12);
    expect(middle.results.map((entry) => entry.id)).not.toContain(MOCK_CATALOG[0]?.id);

    const none = queryCatalog(MOCK_CATALOG, { ...browse, genreId: 99999 });
    expect(none.results).toEqual([]);
    expect(none.totalPages).toBe(1);
    expect(none.totalResults).toBe(0);
  });

  it('não confunde filme e série com o mesmo número', () => {
    const movie = MOCK_CATALOG.find((entry) => entry.mediaType === 'movie');
    expect(movie).toBeTruthy();
    if (!movie) return;
    expect(findDetails(MOCK_CATALOG, 'movie', movie.id)?.title).toBe(movie.title);
    expect(findDetails(MOCK_CATALOG, 'tv', movie.id)).toBeNull();
  });

  it('recusa filtro e gênero inválidos', () => {
    expect(parseMediaFilter('serie')).toBe('all');
    expect(parseMediaFilter(null)).toBe('all');
    expect(parseMediaFilter('tv')).toBe('tv');
    expect(parseGenreId('')).toBeNull();
    expect(parseGenreId('1.5')).toBeNull();
    expect(parseGenreId('-4')).toBeNull();
    expect(parseGenreId('abc')).toBeNull();
    expect(parseGenreId(undefined)).toBeNull();
    expect(parseGenreId(' 18 ')).toBe(18);
  });
});

describe('respostas quebradas da TMDB', () => {
  it('escolhe teaser quando não há trailer e ignora vídeo sem chave', () => {
    expect(pickTrailerUrl(null)).toBeNull();
    expect(pickTrailerUrl({ results: [] })).toBeNull();
    expect(
      pickTrailerUrl({
        results: [
          { site: 'YouTube', type: 'Trailer', key: '', iso_639_1: 'pt' },
          { site: 'YouTube', type: 'Teaser', key: 'teaser-key', iso_639_1: 'pt' },
        ],
      }),
    ).toBe('https://www.youtube.com/watch?v=teaser-key');
    expect(
      pickTrailerUrl({
        results: [
          { site: 'YouTube', type: 'Teaser', key: 'pt-teaser', iso_639_1: 'pt' },
          { site: 'YouTube', type: 'Trailer', key: 'en-trailer', iso_639_1: 'en' },
        ],
      }),
    ).toBe('https://www.youtube.com/watch?v=en-trailer');
  });

  it('completa título, data e listas ausentes', () => {
    expect(mapSummary({ id: 1 }, 'movie')).toMatchObject({
      title: 'Sem título',
      overview: '',
      releaseDate: '',
      voteAverage: 0,
      genreIds: [],
      posterPath: null,
    });
    expect(mapSummary({ id: 2, title: 'Usando o título', first_air_date: '2020-01-01' }, 'tv')).toMatchObject({
      title: 'Usando o título',
      releaseDate: '2020-01-01',
      mediaType: 'tv',
    });
  });

  it('limita o elenco, cai no nome do gênero e separa filme de série', () => {
    const cast = Array.from({ length: 13 }, (_, index) => ({
      id: index + 1,
      name: `Pessoa ${index + 1}`,
      character: '',
    }));
    const movie = mapDetails(
      { id: 5, title: 'Filme', runtime: 100, genres: [], genre_ids: [18, 999], credits: { cast }, videos: {} },
      'movie',
    );
    expect(movie.cast).toHaveLength(12);
    expect(movie.runtime).toBe(100);
    expect(movie.seasons).toBeNull();
    expect(movie.genres.map((genre) => genre.name)).toEqual(['Drama', 'Outros']);
    expect(movie.trailerUrl).toBeNull();

    const series = mapDetails({ id: 6, name: 'Série', episode_run_time: [], number_of_seasons: 1 }, 'tv');
    expect(series.runtime).toBeNull();
    expect(series.seasons).toBe(1);
    expect(genreName(999)).toBe('Outros');
  });

  it('segura totais ausentes na paginação', () => {
    expect(pageFromTmdb(undefined, undefined, undefined, [])).toEqual({
      page: 1,
      totalPages: 1,
      totalResults: 0,
      results: [],
    });
    const results = [item];
    expect(pageFromTmdb(0, 0, undefined, results)).toEqual({
      page: 1,
      totalPages: 1,
      totalResults: 1,
      results,
    });
    expect(pageFromTmdb(3, 8, 90, results)).toMatchObject({ page: 3, totalPages: 8, totalResults: 90 });
  });
});

describe('formatação e favoritos fora do caminho feliz', () => {
  it('formata nota, ano, duração, imagem e inicial', () => {
    expect(formatRating(8)).toBe('8,0');
    expect(formatRating(-1)).toBe('s/n');
    expect(formatRating(Number.NaN)).toBe('s/n');
    expect(formatYear('')).toBe('—');
    expect(formatYear('1998-11-20')).toBe('1998');
    expect(formatYear('sem-data')).toBe('—');
    expect(formatRuntime({ mediaType: 'movie', runtime: 130, seasons: null })).toBe('130 min');
    expect(formatRuntime({ mediaType: 'tv', runtime: 50, seasons: 1 })).toBe('1 temporada · 50 min');
    expect(formatRuntime({ mediaType: 'tv', runtime: null, seasons: 3 })).toBe('3 temporadas');
    expect(formatRuntime({ mediaType: 'movie', runtime: null, seasons: null })).toBeNull();
    expect(formatRuntime({ mediaType: 'tv', runtime: 0, seasons: 0 })).toBeNull();
    expect(imageUrl(null)).toBeNull();
    expect(imageUrl('https://cdn.example/a.jpg')).toBe('https://cdn.example/a.jpg');
    expect(imageUrl('/abc.jpg', 'w185')).toBe('https://image.tmdb.org/t/p/w185/abc.jpg');
    expect(initialOf('  água')).toBe('Á');
    expect(initialOf('   ')).toBe('C');
    expect(mediaLabel('movie')).toBe('Filme');
    expect(mediaLabel('tv')).toBe('Série');
    expect(titleCount(0)).toBe('0 títulos');
    expect(toneBackground(8)).toBe(TONE_GRADIENTS[0]);
    expect(toneBackground(-1)).toBe(TONE_GRADIENTS[1]);
  });

  it('mantém filme e série distintos e descarta lixo no json', () => {
    const series: MediaSummary = { ...item, mediaType: 'tv', title: 'Dark' };
    const saved = toggleFavoriteList(toggleFavoriteList([], item), series);
    expect(saved.map((entry) => entry.title)).toEqual(['Dark', 'Matrix']);
    expect(toggleFavoriteList(saved, item).map((entry) => entry.mediaType)).toEqual(['tv']);

    expect(parseFavorites(null)).toEqual([]);
    expect(parseFavorites('null')).toEqual([]);
    expect(parseFavorites('{}')).toEqual([]);
    expect(parseFavorites('"texto"')).toEqual([]);
    const recovered = parseFavorites(
      JSON.stringify([
        { id: 3, mediaType: 'tv', title: 'Dark', genreIds: [18, 'x', null], posterPath: 12 },
        { id: 4, mediaType: 'person', title: 'Alguém' },
        null,
      ]),
    );
    expect(recovered).toEqual([
      {
        id: 3,
        mediaType: 'tv',
        title: 'Dark',
        overview: '',
        releaseDate: '',
        voteAverage: 0,
        genreIds: [18],
        posterPath: null,
        backdropPath: null,
      },
    ]);
  });

  it('grava e lê de um storage qualquer', () => {
    const memory = {
      value: null as string | null,
      getItem: () => memory.value,
      setItem: (_key: string, value: string) => {
        memory.value = value;
      },
    };
    writeFavorites([item], memory);
    expect(readFavorites(memory)).toEqual([item]);
  });

  it('não dispara depois do cancelamento', () => {
    vi.useFakeTimers();
    const calls: string[] = [];
    const delayed = debounce((value) => calls.push(value), 400);
    delayed.call('a');
    delayed.cancel();
    vi.advanceTimersByTime(500);
    expect(calls).toEqual([]);
    delayed.call('b');
    delayed.flush('c');
    vi.advanceTimersByTime(500);
    expect(calls).toEqual(['c']);
    vi.useRealTimers();
  });
});

describe('detalhe local usado como base', () => {
  it('expõe sinopse e elenco do mock', () => {
    const cidade = findDetails(MOCK_CATALOG, 'movie', 1001);
    expect(cidade?.overview).toContain('Buscapé');
    expect(cidade?.cast[0]?.name).toBe('Alexandre Rodrigues');
    const central = findDetails(MOCK_CATALOG, 'movie', 1002);
    expect(central?.trailerUrl).toBeNull();
    expect(MOCK_CATALOG.length).toBeGreaterThan(12);
    const typed = cidade as MediaDetails | null;
    expect(typed?.mediaType).toBe('movie');
  });
});
