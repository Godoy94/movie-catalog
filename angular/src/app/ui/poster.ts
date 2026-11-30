import { Component, computed, effect, input, signal, untracked } from '@angular/core';
import { imageUrl, initialOf, toneBackground } from '../core/format';

@Component({
  selector: 'app-poster',
  templateUrl: './poster.html',
})
export class Poster {
  readonly title = input.required<string>();
  readonly posterPath = input<string | null>(null);
  readonly toneId = input.required<number>();
  readonly alt = input('');
  readonly size = input<'w342' | 'w500' | 'w780' | 'w1280'>('w500');
  readonly mark = input(true);

  protected readonly failed = signal(false);
  protected readonly src = computed(() => imageUrl(this.posterPath(), this.size()));
  protected readonly background = computed(() => toneBackground(this.toneId()));
  protected readonly initial = computed(() => initialOf(this.title()));

  constructor() {
    effect(() => {
      this.posterPath();
      untracked(() => this.failed.set(false));
    });
  }
}
