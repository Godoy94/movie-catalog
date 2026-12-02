import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BrowseQuery, TmdbPage } from './models';

const env = vi.hoisted(() => ({ key: '' }));

vi.mock('./api-key', () => ({
  getTmdbApiKey: () => env.key,
  isDemoMode: () => env.key.trim().length === 0,
}));

import { getDetails, getPage } from './api';

const browse: BrowseQuery = { query: '', mediaType: 'all', genreId: null, page: 1 };

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function installFetch(handler: (url: string) => Response | Promise<Response>): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn((input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    return Promise.resolve(handler(url));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('API sem chave', () => {
  beforeEach(() => {
    env.key = '';
    vi.unstubAllGlobals();
  });

  it('usa o catálogo local e não chama a rede', async () => {
    const fetchMock = installFetch(() => {
      throw new Error('não deveria chamar a TMDB');
    });
    const page = await getPage({ ...browse, query: 'parasita' });
    expect(page.results[0]?.title).toBe('Parasita');
    expect(fetchMock).not.toHaveBeenCalled();
    await expect(getDetails('tv', 404)).rejects.toThrow('missing');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('API com chave falsa', () => {
  beforeEach(() => {
    env.key = 'chave-falsa';
  });

  it('pede a semana em alta, em português, e descarta pessoa', async () => {
    const fetchMock = installFetch((url) => {
      expect(url).toContain('/trending/all/week');
      expect(url).toContain('api_key=chave-falsa');
      expect(url).toContain('language=pt-BR');
      expect(url).toContain('include_adult=false');
      const body: TmdbPage = {
        page: 1,
        total_pages: 2,
        total_results: 40,
        results: [
          { id: 9, media_type: 'person', name: 'Alguém' },
          { id: 2, media_type: 'movie', title: 'Duna', release_date: '2024-03-01', vote_average: 8.1, genre_ids: [878] },
        ],
      };
      return json(body);
    });
    const page = await getPage(browse);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(page.results.map((entry) => entry.title)).toEqual(['Duna']);
    expect(page.totalResults).toBe(40);
  });

  it('busca série e aplica o gênero em cima da página', async () => {
    installFetch((url) => {
      expect(url).toContain('/search/tv');
      expect(url).toContain('query=dark');
      return json({
        page: 1,
        total_pages: 3,
        total_results: 30,
        results: [
          { id: 1, name: 'Dark', first_air_date: '2017-12-01', vote_average: 8.7, genre_ids: [18] },
          { id: 2, name: 'Outra', vote_average: 7, genre_ids: [35] },
        ],
      });
    });
    const page = await getPage({ query: ' dark ', mediaType: 'tv', genreId: 18, page: 1 });
    expect(page.results).toHaveLength(1);
    expect(page.results[0]).toMatchObject({ title: 'Dark', releaseDate: '2017-12-01', mediaType: 'tv' });
    expect(page.totalResults).toBe(1);
  });

  it('junta filme e série do discover e ordena pela nota', async () => {
    installFetch((url) => {
      if (url.includes('/discover/movie')) {
        expect(url).toContain('with_genres=18');
        expect(url).toContain('sort_by=popularity.desc');
        return json({
          page: 2,
          total_pages: 4,
          total_results: 40,
          results: [{ id: 1, title: 'Filme', vote_average: 6, genre_ids: [18] }],
        });
      }
      expect(url).toContain('/discover/tv');
      return json({
        page: 2,
        total_pages: 9,
        total_results: 80,
        results: [{ id: 2, name: 'Série', vote_average: 9, genre_ids: [18], first_air_date: '2019-01-01' }],
      });
    });
    const page = await getPage({ query: ' ', mediaType: 'all', genreId: 18, page: 2 });
    expect(page.results.map((entry) => entry.title)).toEqual(['Série', 'Filme']);
    expect(page.page).toBe(2);
    expect(page.totalPages).toBe(9);
    expect(page.totalResults).toBe(120);
  });

  it('abre a ficha e traduz erro http', async () => {
    const fetchMock = installFetch((url) => {
      if (url.includes('/movie/550')) {
        expect(url).toContain('append_to_response=credits%2Cvideos');
        return json({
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
      }
      return json({ status_message: 'nope' }, 401);
    });

    const details = await getDetails('movie', 550);
    expect(details.title).toBe('Clube da Luta');
    expect(details.cast).toHaveLength(12);
    expect(details.runtime).toBe(139);
    expect(details.seasons).toBeNull();
    expect(details.trailerUrl).toContain('teaser');
    expect(details.genres[0]?.name).toBe('Drama');
    expect(details.overview).toBe('');

    fetchMock.mockResolvedValueOnce(json({ status_message: 'nope' }, 401));
    await expect(getPage({ ...browse, mediaType: 'movie' })).rejects.toThrow('TMDB 401');
  });

  it('usa os endpoints de popular quando o tipo já está escolhido', async () => {
    const urls: string[] = [];
    installFetch((url) => {
      urls.push(url);
      return json({ page: 1, total_pages: 1, total_results: 0 });
    });
    await getPage({ ...browse, mediaType: 'movie' });
    await getPage({ ...browse, mediaType: 'tv' });
    expect(urls[0]).toContain('/movie/popular');
    expect(urls[1]).toContain('/tv/popular');
  });
});
