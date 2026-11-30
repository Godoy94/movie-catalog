import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import type { MediaSummary } from '../core/models';
import { MediaCard } from './media-card';

const item: MediaSummary = {
  id: 1001,
  mediaType: 'movie',
  title: 'Cidade de Deus',
  overview: 'Rio',
  releaseDate: '2002-01-01',
  voteAverage: 8.6,
  genreIds: [80, 18],
  posterPath: null,
  backdropPath: null,
};

describe('MediaCard', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [MediaCard],
      providers: [provideZonelessChangeDetection(), provideRouter([])],
    }).compileComponents();
  });

  it('mostra título, nota e ação de favorito', async () => {
    const fixture = TestBed.createComponent(MediaCard);
    fixture.componentRef.setInput('item', item);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Cidade de Deus');
    expect(compiled.textContent).toContain('8,6');
    expect(compiled.querySelector('button')?.getAttribute('aria-label')).toBe('Adicionar aos favoritos');
    compiled.querySelector('button')?.click();
    await fixture.whenStable();
    expect(compiled.querySelector('button')?.getAttribute('aria-label')).toBe('Remover dos favoritos');
  });
});
