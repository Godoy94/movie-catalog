import { Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { parseGenreId, parseMediaFilter } from './catalog';
import type { MediaFilter } from './models';

function one(value: unknown): string {
  if (Array.isArray(value)) return one(value[0]);
  return typeof value === 'string' ? value : '';
}

@Injectable({ providedIn: 'root' })
export class BrowseState {
  private readonly router = inject(Router);
  private readonly raw = signal(this.read());

  readonly query = computed(() => this.raw().q.trim());
  readonly mediaType = computed<MediaFilter>(() => parseMediaFilter(this.raw().tipo));
  readonly genreId = computed<number | null>(() => parseGenreId(this.raw().genero));

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.raw.set(this.read()));
  }

  setQuery(query: string): void {
    const next = query.trim();
    const onHome = this.onHome();
    if (next === this.query() && onHome) return;
    void this.router.navigate(['/'], { queryParams: this.pack({ q: next || null }) });
  }

  setMediaType(mediaType: MediaFilter): void {
    if (mediaType === this.mediaType()) return;
    void this.router.navigate(['/'], {
      queryParams: this.pack({ tipo: mediaType === 'all' ? null : mediaType }),
    });
  }

  setGenre(genreId: number | null): void {
    if (genreId === this.genreId()) return;
    void this.router.navigate(['/'], {
      queryParams: this.pack({ genero: genreId ? String(genreId) : null }),
    });
  }

  clearAll(): void {
    void this.router.navigate(['/']);
  }

  private onHome(): boolean {
    const path = this.router.parseUrl(this.router.url).root.children['primary']?.segments.map((segment) => segment.path).join('/') ?? '';
    return path.length === 0;
  }

  private pack(override: { q?: string | null; tipo?: string | null; genero?: string | null } = {}): Record<string, string | null> {
    return {
      q: override.q !== undefined ? override.q : this.query() || null,
      tipo: override.tipo !== undefined ? override.tipo : this.mediaType() === 'all' ? null : this.mediaType(),
      genero:
        override.genero !== undefined ? override.genero : this.genreId() ? String(this.genreId()) : null,
    };
  }

  private read(): { q: string; tipo: string; genero: string } {
    const params = this.router.parseUrl(this.router.url).queryParams;
    return { q: one(params['q']), tipo: one(params['tipo']), genero: one(params['genero']) };
  }
}
