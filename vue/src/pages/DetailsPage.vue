<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { getDetails } from '../catalog/api';
import { toSummary } from '../catalog/catalog';
import { formatRating, formatRuntime, formatYear, imageUrl, initialOf, mediaLabel } from '../catalog/format';
import type { MediaDetails, MediaType } from '../catalog/models';
import { useFavoritesStore } from '../stores/favorites';
import Poster from '../components/Poster.vue';

const route = useRoute();
const favorites = useFavoritesStore();
const details = ref<MediaDetails | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);
let request = 0;

const tipo = computed(() => (Array.isArray(route.params.tipo) ? route.params.tipo[0] : route.params.tipo));
const id = computed(() => Number(Array.isArray(route.params.id) ? route.params.id[0] : route.params.id));
const runtime = computed(() => (details.value ? formatRuntime(details.value) : null));

async function load(type: string | undefined, rawId: number): Promise<void> {
  const token = ++request;
  loading.value = true;
  error.value = null;
  const mediaType: MediaType | null = type === 'movie' || type === 'tv' ? type : null;
  if (!mediaType || !Number.isFinite(rawId)) {
    details.value = null;
    loading.value = false;
    error.value = 'Não foi possível carregar este título.';
    return;
  }
  try {
    const result = await getDetails(mediaType, rawId);
    if (token !== request) return;
    details.value = result;
    document.title = `${result.title} · Cartaz`;
  } catch {
    if (token !== request) return;
    details.value = null;
    error.value = 'Não foi possível carregar este título.';
  } finally {
    if (token === request) loading.value = false;
  }
}

watch([tipo, id], () => void load(tipo.value, id.value), { immediate: true });
</script>

<template>
  <RouterLink to="/" class="mb-4 inline-flex text-sm text-[#d9d3c5] transition hover:text-white">← Voltar ao catálogo</RouterLink>

  <div v-if="loading && !details" class="mt-4 h-[46vh] min-h-[280px] animate-pulse rounded-[28px] bg-white/5" aria-busy="true">
    <span class="sr-only">Carregando título</span>
  </div>
  <div v-else-if="error && !details" role="alert" class="mt-6 rounded-3xl border border-red-400/30 bg-red-950/40 px-6 py-12 text-center">
    <p class="font-display text-3xl">Falha ao carregar</p>
    <p class="mt-2 text-sm text-red-100/80">{{ error }}</p>
    <button type="button" class="mt-5 rounded-full bg-[#e7c27a] px-5 py-2.5 text-sm font-semibold text-[#1a1408]" @click="load(tipo, id)">
      Tentar novamente
    </button>
  </div>
  <article v-else-if="details">
    <div class="relative left-1/2 w-screen -translate-x-1/2">
      <div class="relative h-[46vh] max-h-[520px] min-h-[280px] overflow-hidden">
        <Poster :title="details.title" :poster-path="details.backdropPath || details.posterPath" :tone-id="details.id" :mark="false" size="w1280" />
        <div class="absolute inset-0 bg-gradient-to-t from-[#09080c] via-[#09080c]/45 to-[#09080c]/15" />
      </div>
    </div>
    <div class="relative z-10 -mt-28 grid items-end gap-6 md:grid-cols-[220px_1fr] md:gap-8">
      <div class="relative mx-auto aspect-[2/3] w-40 overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/10 md:mx-0 md:w-full">
        <Poster :title="details.title" :poster-path="details.posterPath" :tone-id="details.id" :alt="`Pôster de ${details.title}`" />
      </div>
      <div>
        <p class="text-[11px] tracking-[0.22em] text-[#e7c27a] uppercase">{{ mediaLabel(details.mediaType) }} · {{ formatYear(details.releaseDate) }}</p>
        <h1 class="mt-2 font-display text-4xl leading-none text-[#f6f1e7] md:text-5xl">{{ details.title }}</h1>
        <p v-if="details.tagline" class="mt-3 font-display text-lg text-[#d9d3c5] italic">{{ details.tagline }}</p>
        <div class="mt-4 flex flex-wrap items-center gap-2 text-sm text-[#d9d3c5]">
          <span class="rounded-full bg-[#e7c27a]/15 px-3 py-1 text-[#e7c27a]">★ {{ formatRating(details.voteAverage) }} · Avaliação</span>
          <span v-if="runtime" class="rounded-full bg-white/5 px-3 py-1 ring-1 ring-white/10">{{ runtime }}</span>
          <RouterLink
            v-for="genre in details.genres"
            :key="genre.id"
            class="rounded-full bg-white/5 px-3 py-1 ring-1 ring-white/10 hover:text-[#e7c27a]"
            :to="{ path: '/', query: { genero: String(genre.id) } }"
          >
            {{ genre.name }}
          </RouterLink>
        </div>
        <div class="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            class="rounded-full bg-[#e7c27a] px-5 py-2.5 text-sm font-semibold text-[#1a1408] transition hover:bg-[#f3dfb0]"
            @click="favorites.toggle(toSummary(details))"
          >
            {{ favorites.has(details.id, details.mediaType) ? 'Remover dos favoritos' : 'Adicionar aos favoritos' }}
          </button>
          <a
            v-if="details.trailerUrl"
            class="inline-flex items-center rounded-full border border-white/20 px-5 py-2.5 text-sm text-[#f6f1e7] transition hover:border-[#e7c27a]"
            :href="details.trailerUrl"
            target="_blank"
            rel="noreferrer"
            >Assistir trailer</a
          >
        </div>
      </div>
    </div>
    <section class="mt-10 max-w-3xl">
      <h2 class="font-display text-2xl">Sinopse</h2>
      <p class="mt-3 text-base leading-relaxed text-[#e7e2d6]">{{ details.overview || 'Sinopse indisponível em português.' }}</p>
    </section>
    <section class="mt-10">
      <h2 class="font-display text-2xl">Elenco</h2>
      <p v-if="details.cast.length === 0" class="mt-3 text-sm text-[#9b968c]">Elenco indisponível.</p>
      <ul v-else class="mt-4 flex gap-4 overflow-x-auto pb-2">
        <li v-for="person in details.cast" :key="person.id" class="w-28 shrink-0">
          <div class="relative aspect-square overflow-hidden rounded-full bg-white/5 ring-1 ring-white/10">
            <img v-if="imageUrl(person.profilePath, 'w185')" :src="imageUrl(person.profilePath, 'w185')!" :alt="person.name" class="h-full w-full object-cover" />
            <span v-else class="grid h-full place-items-center font-display text-2xl text-white/50">{{ initialOf(person.name) }}</span>
          </div>
          <p class="mt-2 line-clamp-2 text-sm font-medium text-[#f6f1e7]">{{ person.name }}</p>
          <p class="line-clamp-2 text-xs text-[#9b968c]">{{ person.character }}</p>
        </li>
      </ul>
    </section>
  </article>
</template>
