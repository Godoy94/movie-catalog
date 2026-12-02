import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { getPage } from '../catalog/api';
import type { MediaFilter, MediaSummary } from '../catalog/models';

export const useBrowseStore = defineStore('browse', () => {
  const items = ref<MediaSummary[]>([]);
  const page = ref(1);
  const totalPages = ref(1);
  const totalResults = ref(0);
  const loading = ref(false);
  const loadingMore = ref(false);
  const error = ref<string | null>(null);
  const query = ref('');
  const mediaType = ref<MediaFilter>('all');
  const genreId = ref<number | null>(null);
  const hero = computed(() => items.value[0] ?? null);
  const canLoadMore = computed(() => page.value < totalPages.value && !loading.value && !loadingMore.value);
  let request = 0;
  let activeKey = '';
  let retryReset = true;

  async function load(reset: boolean): Promise<void> {
    const token = ++request;
    retryReset = reset;
    if (reset) loading.value = true;
    else loadingMore.value = true;
    error.value = null;
    try {
      const result = await getPage({
        query: query.value,
        mediaType: mediaType.value,
        genreId: genreId.value,
        page: reset ? 1 : page.value + 1,
      });
      if (token !== request) return;
      items.value = reset ? result.results : [...items.value, ...result.results];
      page.value = result.page;
      totalPages.value = result.totalPages;
      totalResults.value = result.totalResults;
    } catch {
      if (token !== request) return;
      error.value = 'Não foi possível carregar o catálogo.';
    } finally {
      if (token === request) {
        loading.value = false;
        loadingMore.value = false;
      }
    }
  }

  async function sync(next: { query: string; mediaType: MediaFilter; genreId: number | null }): Promise<void> {
    const key = `${next.query}|${next.mediaType}|${next.genreId ?? ''}`;
    query.value = next.query;
    mediaType.value = next.mediaType;
    genreId.value = next.genreId;
    if (key === activeKey) return;
    activeKey = key;
    await load(true);
  }

  function retry(): Promise<void> {
    return load(retryReset);
  }

  function loadMore(): Promise<void> {
    return load(false);
  }

  return {
    items,
    page,
    totalPages,
    totalResults,
    loading,
    loadingMore,
    error,
    query,
    mediaType,
    genreId,
    hero,
    canLoadMore,
    sync,
    retry,
    loadMore,
  };
});
