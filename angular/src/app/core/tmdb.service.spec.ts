import { provideHttpClient } from '@angular/common/http';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { environment } from '../../environments/environment';
import { TmdbService } from './tmdb.service';

describe('TmdbService', () => {
  beforeEach(() => {
    environment.tmdbApiKey = '';
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideHttpClient(), TmdbService],
    });
  });

  afterEach(() => {
    environment.tmdbApiKey = '';
  });

  it('usa o catálogo local quando não há chave', async () => {
    const service = TestBed.inject(TmdbService);
    const page = await service.getPage({ query: 'parasita', mediaType: 'all', genreId: null, page: 1 });
    expect(page.results[0]?.title).toBe('Parasita');
    expect(page.results[0]?.posterPath).toBeNull();
  });

  it('abre os detalhes locais com elenco', async () => {
    const service = TestBed.inject(TmdbService);
    const details = await service.getDetails('movie', 1007);
    expect(details.cast.length).toBeGreaterThan(0);
    expect(details.trailerUrl).toContain('youtube.com');
  });

  it('falha quando o título não existe no mock', async () => {
    const service = TestBed.inject(TmdbService);
    await expect(service.getDetails('tv', 404)).rejects.toThrow('missing');
  });
});
