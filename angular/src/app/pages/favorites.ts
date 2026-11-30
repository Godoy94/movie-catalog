import { Component, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { FavoritesService } from '../core/favorites.service';
import { titleCount } from '../core/format';
import { MediaCard } from '../ui/media-card';

@Component({
  selector: 'app-favorites',
  imports: [RouterLink, MediaCard],
  templateUrl: './favorites.html',
})
export class Favorites {
  protected readonly favorites = inject(FavoritesService);
  protected readonly titleCount = titleCount;

  constructor() {
    inject(Title).setTitle('Favoritos · Cartaz');
  }
}
