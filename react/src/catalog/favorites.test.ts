import { beforeEach, describe, expect, it } from 'vitest';
import { FAVORITES_KEY } from './favorites-core';
import { getFavoriteSnapshot, resetFavorites, toggleFavorite } from './favorites';
import type { MediaSummary } from './models';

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

describe('favoritos', () => {
  beforeEach(() => {
    localStorage.clear();
    resetFavorites();
  });

  it('grava e remove no localStorage', () => {
    toggleFavorite(item);
    expect(getFavoriteSnapshot().map((entry) => entry.title)).toEqual(['Dark']);
    expect(JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? '[]')).toHaveLength(1);
    resetFavorites();
    expect(getFavoriteSnapshot()).toHaveLength(1);
    toggleFavorite(item);
    expect(getFavoriteSnapshot()).toEqual([]);
  });
});
