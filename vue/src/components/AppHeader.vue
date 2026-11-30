<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { SEARCH_DEBOUNCE_MS } from '../catalog/catalog';
import { useFavoritesStore } from '../stores/favorites';

const route = useRoute();
const router = useRouter();
const favorites = useFavoritesStore();
const q = computed(() => (typeof route.query.q === 'string' ? route.query.q : ''));
const draft = ref(q.value);
const focused = ref(false);
let timer: ReturnType<typeof setTimeout> | null = null;

watch(
  q,
  (value) => {
    if (!focused.value) draft.value = value;
  },
  { immediate: true },
);

watch(draft, (value) => {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    if (value.trim() === q.value.trim()) return;
    commit(value);
  }, SEARCH_DEBOUNCE_MS);
});

onBeforeUnmount(() => {
  if (timer) clearTimeout(timer);
});

function commit(value: string): void {
  if (timer) clearTimeout(timer);
  const query: Record<string, string> = {};
  for (const [key, entry] of Object.entries(route.query)) {
    if (typeof entry === 'string') query[key] = entry;
  }
  const trimmed = value.trim();
  if (trimmed) query.q = trimmed;
  else delete query.q;
  void router.push({ path: '/', query });
}

function linkClass(active: boolean): string {
  return active
    ? 'rounded-full bg-white/10 px-3 py-1.5 text-sm text-[#e7c27a] transition'
    : 'rounded-full px-3 py-1.5 text-sm text-[#d9d3c5] transition hover:bg-white/5 hover:text-white';
}

function clearSearch(): void {
  draft.value = '';
  commit('');
}
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-white/10 bg-[#09080c]/80 backdrop-blur-xl">
    <div class="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:gap-6 md:px-6">
      <div class="flex items-center justify-between gap-4">
        <RouterLink to="/" class="flex items-center gap-2 font-display text-2xl tracking-tight text-[#f6f1e7] italic">
          <svg viewBox="0 0 32 32" class="h-8 w-8" aria-hidden="true">
            <rect x="4" y="6" width="24" height="20" rx="3" fill="none" stroke="#e7c27a" stroke-width="1.6" />
            <path d="M4 12.5h24M4 19.5h24" stroke="#e7c27a" stroke-width="1.4" />
            <path d="M11 6v20M21 6v20" stroke="#e7c27a" stroke-width="1.2" opacity="0.7" />
          </svg>
          Cartaz
        </RouterLink>
        <nav class="flex items-center gap-1 text-sm" aria-label="Principal">
          <RouterLink to="/" custom v-slot="{ href, navigate, isExactActive }">
            <a :href="href" :class="linkClass(isExactActive)" @click="navigate">Início</a>
          </RouterLink>
          <RouterLink to="/favoritos" custom v-slot="{ href, navigate, isActive }">
            <a :href="href" :class="[linkClass(isActive), 'inline-flex items-center gap-1.5']" @click="navigate">
              Favoritos
              <span v-if="favorites.count > 0" class="rounded-full bg-[#e7c27a] px-1.5 text-[10px] font-semibold text-[#1a1408]">
                {{ favorites.count }}
              </span>
            </a>
          </RouterLink>
        </nav>
      </div>
      <form class="relative w-full md:ml-auto md:max-w-sm" role="search" @submit.prevent="commit(draft)">
        <label class="sr-only" for="busca">Buscar filmes e séries</label>
        <svg viewBox="0 0 24 24" class="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#9b968c]" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6" />
          <path d="M16 16l5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
        </svg>
        <input
          id="busca"
          v-model="draft"
          type="search"
          placeholder="Buscar filmes e séries"
          autocomplete="off"
          class="w-full rounded-full border border-white/10 bg-white/5 py-2.5 pr-10 pl-11 text-sm text-[#f6f1e7] outline-none placeholder:text-[#9b968c] focus:border-[#e7c27a]/70"
          @focus="focused = true"
          @blur="focused = false"
        />
        <button
          v-if="draft"
          type="button"
          class="absolute top-1/2 right-3 -translate-y-1/2 text-xs text-[#9b968c] hover:text-white"
          aria-label="Limpar busca"
          @click="clearSearch"
        >
          ✕
        </button>
      </form>
    </div>
  </header>
</template>
