import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FavoritesService } from '../core/favorites.service';
import { formatRating, formatYear, mediaLabel } from '../core/format';
import type { MediaSummary } from '../core/models';
import { Poster } from './poster';

@Component({
  selector: 'app-media-card',
  imports: [RouterLink, Poster],
  templateUrl: './media-card.html',
})
export class MediaCard {
  readonly item = input.required<MediaSummary>();
  private readonly favorites = inject(FavoritesService);

  protected readonly saved = computed(() => this.favorites.has(this.item().id, this.item().mediaType));
  protected readonly rating = computed(() => formatRating(this.item().voteAverage));
  protected readonly meta = computed(
    () => `${formatYear(this.item().releaseDate)} · ${mediaLabel(this.item().mediaType)}`,
  );

  protected onToggle(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.favorites.toggle(this.item());
  }
}
