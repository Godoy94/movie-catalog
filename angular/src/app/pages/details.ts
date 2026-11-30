import { Component, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSummary } from '../core/catalog';
import { FavoritesService } from '../core/favorites.service';
import { formatRating, formatRuntime, formatYear, imageUrl, initialOf, mediaLabel } from '../core/format';
import type { MediaDetails } from '../core/models';
import { TmdbService } from '../core/tmdb.service';
import { Poster } from '../ui/poster';

@Component({
  selector: 'app-details',
  imports: [RouterLink, Poster],
  templateUrl: './details.html',
})
export class Details {
  private readonly route = inject(ActivatedRoute);
  private readonly tmdb = inject(TmdbService);
  private readonly title = inject(Title);
  protected readonly favorites = inject(FavoritesService);
  private readonly params = toSignal(this.route.paramMap, { initialValue: this.route.snapshot.paramMap });
  protected readonly details = signal<MediaDetails | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  private request = 0;

  protected readonly formatRating = formatRating;
  protected readonly formatYear = formatYear;
  protected readonly formatRuntime = formatRuntime;
  protected readonly mediaLabel = mediaLabel;
  protected readonly initialOf = initialOf;
  protected readonly imageUrl = imageUrl;
  protected readonly toSummary = toSummary;

  constructor() {
    effect(() => {
      const params = this.params();
      const tipo = params?.get('tipo') ?? null;
      const id = Number(params?.get('id'));
      untracked(() => {
        void this.load(tipo, id);
      });
    });
  }

  protected retry(): void {
    const params = this.params();
    void this.load(params?.get('tipo') ?? null, Number(params?.get('id')));
  }

  protected toggle(): void {
    const details = this.details();
    if (details) this.favorites.toggle(toSummary(details));
  }

  private async load(tipo: string | null, id: number): Promise<void> {
    const token = ++this.request;
    this.loading.set(true);
    this.error.set(null);
    if ((tipo !== 'movie' && tipo !== 'tv') || !Number.isFinite(id)) {
      this.details.set(null);
      this.loading.set(false);
      this.error.set('Não foi possível carregar este título.');
      return;
    }
    try {
      const details = await this.tmdb.getDetails(tipo, id);
      if (token !== this.request) return;
      this.details.set(details);
      this.title.setTitle(`${details.title} · Cartaz`);
    } catch {
      if (token !== this.request) return;
      this.details.set(null);
      this.error.set('Não foi possível carregar este título.');
    } finally {
      if (token === this.request) this.loading.set(false);
    }
  }
}
