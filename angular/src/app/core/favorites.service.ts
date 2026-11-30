import { Injectable, computed, signal } from '@angular/core';
import { hasFavorite, readFavorites, toggleFavoriteList, writeFavorites } from './favorites-core';
import type { MediaSummary, MediaType } from './models';

@Injectable({ providedIn: 'root' })
export class FavoritesService {
  readonly items = signal<MediaSummary[]>(readFavorites());
  readonly count = computed(() => this.items().length);

  has(id: number, mediaType: MediaType): boolean {
    return hasFavorite(this.items(), id, mediaType);
  }

  toggle(item: MediaSummary): void {
    const next = toggleFavoriteList(this.items(), item);
    this.items.set(next);
    writeFavorites(next);
  }
}
