import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { isDemoMode } from '../core/api-key';
import { BrowseState } from '../core/browse-state';
import { FavoritesService } from '../core/favorites.service';
import { formatRating, formatYear, mediaLabel, titleCount, toneBackground } from '../core/format';
import { GENRES } from '../core/genres';
import type { MediaFilter, MediaSummary } from '../core/models';
import { TmdbService } from '../core/tmdb.service';
import { MediaCard } from '../ui/media-card';
import { Poster } from '../ui/poster';

@Component({
  selector: 'app-home',
  imports: [RouterLink, MediaCard, Poster],
  templateUrl: './home.html',
})
export class Home {
  private readonly tmdb = inject(TmdbService);
  protected readonly browse = inject(BrowseState);
  protected readonly favorites = inject(FavoritesService);
  protected readonly genres = GENRES;
  protected readonly demo = isDemoMode();
  protected readonly filters: readonly { id: MediaFilter; label: string }[] = [
    { id: 'all', label: 'Todos' },
    { id: 'movie', label: 'Filmes' },
    { id: 'tv', label: 'Séries' },
  ];
  protected readonly skeletons = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  protected readonly items = signal<MediaSummary[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadingMore = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly page = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly totalResults = signal(0);
  private request = 0;
  private retryFromStart = true;

  protected readonly hero = computed(() => this.items()[0] ?? null);
  protected readonly canLoadMore = computed(() => this.page() < this.totalPages() && !this.loading() && !this.loadingMore());
  protected readonly countLabel = computed(() => titleCount(this.totalResults()));
  protected readonly formatRating = formatRating;
  protected readonly formatYear = formatYear;
  protected readonly mediaLabel = mediaLabel;
  protected readonly toneBackground = toneBackground;

  constructor() {
    inject(Title).setTitle('Cartaz — filmes e séries');
    effect(() => {
      const query = this.browse.query();
      const mediaType = this.browse.mediaType();
      const genreId = this.browse.genreId();
      untracked(() => {
        void this.load(true, query, mediaType, genreId);
      });
    });
  }

  protected retry(): void {
    void this.load(this.retryFromStart, this.browse.query(), this.browse.mediaType(), this.browse.genreId());
  }

  protected loadMore(): void {
    void this.load(false, this.browse.query(), this.browse.mediaType(), this.browse.genreId());
  }

  protected toggleHero(item: MediaSummary): void {
    this.favorites.toggle(item);
  }

  private async load(reset: boolean, query: string, mediaType: MediaFilter, genreId: number | null): Promise<void> {
    const token = ++this.request;
    this.retryFromStart = reset;
    if (reset) this.loading.set(true);
    else this.loadingMore.set(true);
    this.error.set(null);
    try {
      const result = await this.tmdb.getPage({
        query,
        mediaType,
        genreId,
        page: reset ? 1 : this.page() + 1,
      });
      if (token !== this.request) return;
      this.items.set(reset ? result.results : [...this.items(), ...result.results]);
      this.page.set(result.page);
      this.totalPages.set(result.totalPages);
      this.totalResults.set(result.totalResults);
    } catch {
      if (token !== this.request) return;
      this.error.set('Não foi possível carregar o catálogo.');
    } finally {
      if (token === this.request) {
        this.loading.set(false);
        this.loadingMore.set(false);
      }
    }
  }
}
