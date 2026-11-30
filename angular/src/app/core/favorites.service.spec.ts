import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { FAVORITES_KEY } from './favorites-core';
import { FavoritesService } from './favorites.service';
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

describe('FavoritesService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });

  it('persiste a lista no localStorage', () => {
    const service = TestBed.inject(FavoritesService);
    expect(service.count()).toBe(0);
    service.toggle(item);
    expect(service.has(2004, 'tv')).toBe(true);
    const stored = JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? '[]') as MediaSummary[];
    expect(stored[0]?.title).toBe('Dark');
    service.toggle(item);
    expect(service.items()).toEqual([]);
    expect(localStorage.getItem(FAVORITES_KEY)).toBe('[]');
  });

  it('reidrata o que já estava salvo', () => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify([item]));
    const service = TestBed.inject(FavoritesService);
    expect(service.count()).toBe(1);
    expect(service.has(2004, 'tv')).toBe(true);
  });
});
