import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { hasFavorite, readFavorites, toggleFavoriteList, writeFavorites } from '../catalog/favorites-core';
import type { MediaSummary, MediaType } from '../catalog/models';

export const useFavoritesStore = defineStore('favorites', () => {
  const items = ref<MediaSummary[]>(readFavorites());
  const count = computed(() => items.value.length);

  function toggle(item: MediaSummary): void {
    items.value = toggleFavoriteList(items.value, item);
    writeFavorites(items.value);
  }

  function has(id: number, mediaType: MediaType): boolean {
    return hasFavorite(items.value, id, mediaType);
  }

  return { items, count, toggle, has };
});
