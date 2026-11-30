import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { FAVORITES_KEY } from '../catalog/favorites-core';
import type { MediaSummary } from '../catalog/models';
import { useFavoritesStore } from './favorites';

const item: MediaSummary = {
  id: 2004,
  mediaType: 'tv',
  title: 'Dark',
  overview: 'Tempo',
  releaseDate: '2017-01-01',
  voteAverage: 8.7,
  genreIds: [18],
  posterPath: null,
  backdropPath: null,
};

describe('favorites store', () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
  });

  it('grava e remove no localStorage', () => {
    const store = useFavoritesStore();
    store.toggle(item);
    expect(store.count).toBe(1);
    expect(localStorage.getItem(FAVORITES_KEY)).toContain('Dark');
    store.toggle(item);
    expect(store.items).toEqual([]);
  });

  it('reidrata a lista salva', () => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify([item]));
    setActivePinia(createPinia());
    const store = useFavoritesStore();
    expect(store.has(2004, 'tv')).toBe(true);
  });
});
