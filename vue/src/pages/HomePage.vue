<script setup lang="ts">
import { onMounted, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { isDemoMode } from '../catalog/api-key';
import { parseGenreId, parseMediaFilter } from '../catalog/catalog';
import { formatRating, formatYear, mediaLabel, titleCount } from '../catalog/format';
import { GENRES } from '../catalog/genres';
import type { MediaFilter } from '../catalog/models';
import { useBrowseStore } from '../stores/browse';
import { useFavoritesStore } from '../stores/favorites';
import MediaCard from '../components/MediaCard.vue';
import Poster from '../components/Poster.vue';

const route = useRoute();
const router = useRouter();
const browse = useBrowseStore();
const favorites = useFavoritesStore();
const demo = isDemoMode();
const filters: readonly { id: MediaFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'movie', label: 'Filmes' },
  { id: 'tv', label: 'Séries' },
];
const skeletons = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

function textQuery(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

watch(
  () => [route.query.q, route.query.tipo, route.query.genero],
  () => {
    void browse.sync({
      query: textQuery(route.query.q) ?? '',
      mediaType: parseMediaFilter(textQuery(route.query.tipo)),
      genreId: parseGenreId(textQuery(route.query.genero)),
    });
  },
  { immediate: true },
);

onMounted(() => {
  document.title = 'Cartaz — filmes e séries';
});

function update(next: Record<string, string | null>): void {
  const query: Record<string, string> = {};
  for (const [key, value] of Object.entries(route.query)) {
    if (typeof value === 'string') query[key] = value;
  }
  for (const [key, value] of Object.entries(next)) {
    if (value) query[key] = value;
    else delete query[key];
  }
  void router.push({ path: '/', query });
}

function chip(active: boolean): string {
  return active
    ? 'shrink-0 rounded-full bg-[#f6f1e7] px-3 py-1.5 text-xs font-semibold text-[#1a1408]'
    : 'shrink-0 rounded-full bg-white/5 px-3 py-1.5 text-xs text-[#d9d3c5] ring-1 ring-white/10 hover:bg-white/10';
}
</script>

<template>
  <p v-if="demo" class="mb-5 rounded-2xl border border-[#e7c27a]/25 bg-[#e7c27a]/10 px-4 py-3 text-sm leading-relaxed text-[#f3dfb0]">
    Modo demonstração: sem chave da TMDB, o Cartaz usa um catálogo local.
  </p>

  <div
    v-if="!browse.query && browse.loading && browse.items.length === 0 && !browse.error"
    class="mb-6 h-[340px] animate-pulse rounded-[28px] bg-white/5 ring-1 ring-white/10 md:h-[460px]"
  />
  <section v-if="!browse.query && browse.hero" class="relative mb-6 min-h-[340px] overflow-hidden rounded-[28px] ring-1 ring-white/10 md:min-h-[460px]">
    <div class="absolute inset-0">
      <Poster
        :title="browse.hero.title"
        :poster-path="browse.hero.backdropPath || browse.hero.posterPath"
        :tone-id="browse.hero.id"
        :mark="false"
        size="w1280"
      />
    </div>
    <div class="absolute inset-0 bg-gradient-to-r from-[#09080c] via-[#09080c]/75 to-transparent" />
    <div class="absolute inset-0 bg-gradient-to-t from-[#09080c] via-transparent to-[#09080c]/20" />
    <div class="relative flex min-h-[340px] flex-col justify-end p-6 md:min-h-[460px] md:p-10">
      <p class="text-[11px] font-medium tracking-[0.28em] text-[#e7c27a] uppercase">Em alta</p>
      <h1 class="mt-3 max-w-3xl font-display text-4xl leading-[0.95] text-[#f6f1e7] md:text-6xl">{{ browse.hero.title }}</h1>
      <p class="mt-4 line-clamp-3 max-w-xl text-sm leading-relaxed text-[#e7e2d6] md:text-base">{{ browse.hero.overview }}</p>
      <div class="mt-6 flex flex-wrap items-center gap-3">
        <RouterLink
          class="inline-flex items-center justify-center rounded-full bg-[#e7c27a] px-5 py-2.5 text-sm font-semibold text-[#1a1408] transition hover:bg-[#f3dfb0]"
          :to="`/titulo/${browse.hero.mediaType}/${browse.hero.id}`"
        >
          Ver detalhes
        </RouterLink>
        <button
          type="button"
          class="inline-flex items-center justify-center rounded-full border border-white/20 bg-black/30 px-5 py-2.5 text-sm font-medium text-[#f6f1e7] backdrop-blur transition hover:border-[#e7c27a]/60"
          @click="favorites.toggle(browse.hero)"
        >
          {{ favorites.has(browse.hero.id, browse.hero.mediaType) ? 'Nos favoritos' : 'Favoritar' }}
        </button>
        <span class="text-sm text-[#d9d3c5]">
          ★ {{ formatRating(browse.hero.voteAverage) }} · {{ formatYear(browse.hero.releaseDate) }} · {{ mediaLabel(browse.hero.mediaType) }}
        </span>
      </div>
    </div>
  </section>

  <div class="mb-5 flex flex-col gap-3">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="inline-flex w-fit rounded-full bg-black/40 p-1 ring-1 ring-white/10" role="group" aria-label="Tipo">
        <button
          v-for="filter in filters"
          :key="filter.id"
          type="button"
          class="rounded-full px-3 py-1.5 text-sm"
          :class="browse.mediaType === filter.id ? 'bg-[#e7c27a] font-semibold text-[#1a1408]' : 'text-[#d9d3c5] hover:text-white'"
          :aria-pressed="browse.mediaType === filter.id"
          @click="update({ tipo: filter.id === 'all' ? null : filter.id })"
        >
          {{ filter.label }}
        </button>
      </div>
      <p class="text-sm text-[#9b968c]" aria-live="polite">{{ titleCount(browse.totalResults) }}</p>
    </div>
    <div class="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Gêneros">
      <button type="button" :class="chip(browse.genreId === null)" :aria-pressed="browse.genreId === null" @click="update({ genero: null })">
        Todos os gêneros
      </button>
      <button
        v-for="genre in GENRES"
        :key="genre.id"
        type="button"
        :class="chip(browse.genreId === genre.id)"
        :aria-pressed="browse.genreId === genre.id"
        @click="update({ genero: String(genre.id) })"
      >
        {{ genre.name }}
      </button>
    </div>
  </div>

  <div class="mb-4">
    <h1 v-if="browse.query" class="font-display text-3xl text-[#f6f1e7] md:text-4xl">Resultados para “{{ browse.query }}”</h1>
    <h2 v-else class="font-display text-3xl text-[#f6f1e7] md:text-4xl">Em cartaz</h2>
  </div>

  <div v-if="browse.error" role="alert" class="mb-5 rounded-3xl border border-red-400/30 bg-red-950/40 px-6 py-8 text-center">
    <p class="font-display text-3xl text-[#f6f1e7]">Falha ao carregar</p>
    <p class="mt-2 text-sm text-red-100/80">{{ browse.error }}</p>
    <button type="button" class="mt-5 rounded-full bg-[#e7c27a] px-5 py-2.5 text-sm font-semibold text-[#1a1408]" @click="browse.retry()">
      Tentar novamente
    </button>
  </div>

  <div
    v-if="browse.loading && browse.items.length === 0"
    class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-6"
    aria-busy="true"
    aria-live="polite"
  >
    <span class="sr-only">Carregando catálogo</span>
    <div v-for="item in skeletons" :key="item" class="aspect-[2/3] animate-pulse rounded-2xl bg-white/5 ring-1 ring-white/10" />
  </div>
  <template v-else-if="browse.items.length > 0">
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-6">
      <MediaCard v-for="item in browse.items" :key="`${item.mediaType}-${item.id}`" :item="item" />
    </div>
    <div v-if="browse.canLoadMore || browse.loadingMore" class="mt-8 flex justify-center">
      <button
        type="button"
        class="rounded-full border border-white/15 px-5 py-2.5 text-sm text-[#f6f1e7] transition hover:border-[#e7c27a] disabled:opacity-50"
        :disabled="browse.loadingMore"
        @click="browse.loadMore()"
      >
        {{ browse.loadingMore ? 'Carregando…' : 'Carregar mais' }}
      </button>
    </div>
  </template>
  <div v-else-if="!browse.error" class="rounded-3xl border border-dashed border-white/15 px-6 py-16 text-center">
    <p class="font-display text-3xl text-[#f6f1e7]">Nenhum título encontrado</p>
    <p class="mt-2 text-sm text-[#9b968c]">Tente outro nome ou limpe os filtros.</p>
    <button type="button" class="mt-5 rounded-full border border-white/15 px-5 py-2.5 text-sm text-[#f6f1e7] hover:border-[#e7c27a]" @click="router.push('/')">
      Limpar filtros
    </button>
  </div>
</template>
