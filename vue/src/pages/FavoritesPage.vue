<script setup lang="ts">
import { onMounted } from 'vue';
import { RouterLink } from 'vue-router';
import { titleCount } from '../catalog/format';
import { useFavoritesStore } from '../stores/favorites';
import MediaCard from '../components/MediaCard.vue';

const favorites = useFavoritesStore();
onMounted(() => {
  document.title = 'Favoritos · Cartaz';
});
</script>

<template>
  <div class="mb-6 flex items-end justify-between gap-4">
    <div>
      <p class="text-[11px] tracking-[0.22em] text-[#e7c27a] uppercase">Sua lista</p>
      <h1 class="mt-2 font-display text-4xl text-[#f6f1e7]">Favoritos</h1>
    </div>
    <p v-if="favorites.count > 0" class="text-sm text-[#9b968c]">{{ titleCount(favorites.count) }}</p>
  </div>
  <div v-if="favorites.items.length === 0" class="rounded-3xl border border-dashed border-white/15 px-6 py-16 text-center">
    <p class="font-display text-3xl text-[#f6f1e7]">Sua lista está vazia</p>
    <p class="mt-2 text-sm text-[#9b968c]">Salve filmes e séries para assistir depois.</p>
    <RouterLink to="/" class="mt-5 inline-flex rounded-full bg-[#e7c27a] px-5 py-2.5 text-sm font-semibold text-[#1a1408]">Explorar o catálogo</RouterLink>
  </div>
  <div v-else class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-6">
    <MediaCard v-for="item in favorites.items" :key="`${item.mediaType}-${item.id}`" :item="item" />
  </div>
</template>
