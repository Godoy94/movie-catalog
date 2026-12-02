import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BrowseQuery, MediaSummary, PageResult } from '../catalog/models';

const getPage = vi.hoisted(() => vi.fn<(options: BrowseQuery) => Promise<PageResult<MediaSummary>>>());

vi.mock('../catalog/api', () => ({
  getPage,
}));

import { useBrowseStore } from './browse';

function item(id: number, title: string): MediaSummary {
  return {
    id,
    mediaType: 'movie',
    title,
    overview: '',
    releaseDate: '2000-01-01',
    voteAverage: 7,
    genreIds: [],
    posterPath: null,
    backdropPath: null,
  };
}

describe('busca', () => {
  beforeEach(() => {
    getPage.mockReset();
    setActivePinia(createPinia());
  });

  it('mostra o carregamento e não repete a mesma consulta', async () => {
    let resolvePage: (value: PageResult<MediaSummary>) => void = () => {};
    getPage.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePage = resolve;
        }),
    );
    const store = useBrowseStore();
    const pending = store.sync({ query: '', mediaType: 'all', genreId: null });
    expect(store.loading).toBe(true);
    expect(store.hero).toBeNull();
    resolvePage({ page: 1, totalPages: 1, totalResults: 1, results: [item(1, 'Um')] });
    await pending;
    expect(store.loading).toBe(false);
    expect(store.hero?.title).toBe('Um');
    expect(store.canLoadMore).toBe(false);

    await store.sync({ query: '', mediaType: 'all', genreId: null });
    expect(getPage).toHaveBeenCalledTimes(1);
  });

  it('ignora a resposta que chega atrasada', async () => {
    let resolveFirst: (value: PageResult<MediaSummary>) => void = () => {};
    getPage.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirst = resolve;
        }),
    );
    getPage.mockResolvedValueOnce({ page: 1, totalPages: 1, totalResults: 1, results: [item(2, 'Nova')] });
    const store = useBrowseStore();
    const first = store.sync({ query: '', mediaType: 'all', genreId: null });
    const second = store.sync({ query: 'nova', mediaType: 'all', genreId: null });
    resolveFirst({ page: 1, totalPages: 1, totalResults: 1, results: [item(1, 'Antiga')] });
    await first;
    await second;
    expect(store.query).toBe('nova');
    expect(store.items.map((entry) => entry.title)).toEqual(['Nova']);
    expect(store.error).toBeNull();
  });

  it('acumula a próxima página e repete só ela quando a carga falha', async () => {
    getPage
      .mockResolvedValueOnce({ page: 1, totalPages: 2, totalResults: 2, results: [item(1, 'Um')] })
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ page: 2, totalPages: 2, totalResults: 2, results: [item(2, 'Dois')] });
    const store = useBrowseStore();
    await store.sync({ query: '', mediaType: 'all', genreId: null });
    expect(store.canLoadMore).toBe(true);
    await store.loadMore();
    expect(store.error).toBe('Não foi possível carregar o catálogo.');
    expect(store.items.map((entry) => entry.title)).toEqual(['Um']);
    await store.retry();
    expect(getPage).toHaveBeenLastCalledWith({ query: '', mediaType: 'all', genreId: null, page: 2 });
    expect(store.items.map((entry) => entry.title)).toEqual(['Um', 'Dois']);
    expect(store.canLoadMore).toBe(false);
    expect(store.error).toBeNull();
  });

  it('repete a busca nova em vez de acrescentar na lista antiga', async () => {
    getPage
      .mockResolvedValueOnce({ page: 1, totalPages: 3, totalResults: 3, results: [item(1, 'Um')] })
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ page: 1, totalPages: 1, totalResults: 1, results: [item(9, 'Busca')] });
    const store = useBrowseStore();
    await store.sync({ query: '', mediaType: 'all', genreId: null });
    await store.sync({ query: 'busca', mediaType: 'movie', genreId: null });
    expect(store.error).toBe('Não foi possível carregar o catálogo.');
    expect(store.items.map((entry) => entry.title)).toEqual(['Um']);
    await store.retry();
    expect(getPage).toHaveBeenLastCalledWith({ query: 'busca', mediaType: 'movie', genreId: null, page: 1 });
    expect(store.items.map((entry) => entry.title)).toEqual(['Busca']);
  });

  it('zera o destaque quando não há resultado', async () => {
    getPage.mockResolvedValue({ page: 1, totalPages: 1, totalResults: 0, results: [] });
    const store = useBrowseStore();
    await store.sync({ query: 'nada', mediaType: 'tv', genreId: 27 });
    expect(store.hero).toBeNull();
    expect(store.totalResults).toBe(0);
    expect(store.canLoadMore).toBe(false);
    expect(store.error).toBeNull();
  });
});
