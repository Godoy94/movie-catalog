import { Component, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { BrowseState } from '../core/browse-state';
import { SEARCH_DEBOUNCE_MS, debounce } from '../core/catalog';
import { FavoritesService } from '../core/favorites.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.html',
})
export class Header {
  protected readonly browse = inject(BrowseState);
  protected readonly favorites = inject(FavoritesService);
  protected readonly draft = signal('');
  private focused = false;
  private readonly debounced = debounce((value: string) => this.browse.setQuery(value), SEARCH_DEBOUNCE_MS);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.debounced.cancel());
    effect(() => {
      const query = this.browse.query();
      if (!this.focused) untracked(() => this.draft.set(query));
    });
  }

  protected onInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.draft.set(value);
    this.debounced.call(value);
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.debounced.flush(this.draft());
  }

  protected onFocus(): void {
    this.focused = true;
  }

  protected onBlur(): void {
    this.focused = false;
  }

  protected clear(): void {
    this.debounced.cancel();
    this.draft.set('');
    this.browse.setQuery('');
  }

  protected linkClass(active: boolean): string {
    return active
      ? 'rounded-full bg-white/10 px-3 py-1.5 text-sm text-[#e7c27a] transition'
      : 'rounded-full px-3 py-1.5 text-sm text-[#d9d3c5] transition hover:bg-white/5 hover:text-white';
  }
}
