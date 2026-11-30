<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { formatRating, formatYear, mediaLabel } from '../catalog/format';
import type { MediaSummary } from '../catalog/models';
import { useFavoritesStore } from '../stores/favorites';
import Poster from './Poster.vue';

const props = defineProps<{ item: MediaSummary }>();
const favorites = useFavoritesStore();
const saved = computed(() => favorites.has(props.item.id, props.item.mediaType));
const meta = computed(() => `${formatYear(props.item.releaseDate)} · ${mediaLabel(props.item.mediaType)}`);
</script>

<template>
  <article class="group relative aspect-[2/3] overflow-hidden rounded-2xl bg-[#14141b] ring-1 ring-white/10 transition duration-300 hover:-translate-y-1 hover:ring-[#e7c27a]/70">
    <Poster :title="item.title" :poster-path="item.posterPath" :tone-id="item.id" :alt="`Pôster de ${item.title}`" />
    <RouterLink
      :to="`/titulo/${item.mediaType}/${item.id}`"
      class="absolute inset-0 z-10 rounded-2xl"
      :aria-label="`Ver detalhes de ${item.title}`"
    />
    <button
      type="button"
      class="absolute top-2 left-2 z-20 grid h-9 w-9 place-items-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black/80"
      :aria-pressed="saved"
      :aria-label="saved ? 'Remover dos favoritos' : 'Adicionar aos favoritos'"
      @click.stop.prevent="favorites.toggle(item)"
    >
      <svg viewBox="0 0 24 24" class="h-4 w-4" aria-hidden="true">
        <path
          d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9z"
          :fill="saved ? '#e7c27a' : 'none'"
          stroke="#e7c27a"
          stroke-width="1.6"
        />
      </svg>
    </button>
    <span class="pointer-events-none absolute top-2 right-2 z-20 rounded-full bg-black/70 px-2 py-1 text-[11px] text-[#f6f1e7] backdrop-blur">
      ★ {{ formatRating(item.voteAverage) }}
    </span>
    <div class="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black via-black/80 to-transparent p-3 pt-16">
      <h3 class="line-clamp-2 font-display text-lg leading-tight text-white">{{ item.title }}</h3>
      <p class="mt-1 text-[11px] tracking-[0.14em] text-[#d9d3c5] uppercase">{{ meta }}</p>
    </div>
  </article>
</template>
